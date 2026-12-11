const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");

process.env.ADMIN_EMAIL = "Test.Admin@example.test";
process.env.ADMIN_PASSWORD = "Strong-test-password-2026";
process.env.JWT_SECRET = "test-secret-with-more-than-thirty-two-bytes";
process.env.AFRICAS_TALKING_USERNAME = "";
process.env.AFRICAS_TALKING_API_KEY = "";

const app = require("../server");
const Attendance = require("../models/Attendance");
const SmsMessage = require("../models/SmsMessage");
const Student = require("../models/Student");
const requireAuth = require("../middleware/requireAuth");

app.get("/api/test/protected", requireAuth, (req, res) => {
    res.json({ success: true, email: req.auth.email });
});

let server;
let baseUrl;

before(async () => {
    server = app.listen(0, "127.0.0.1");
    await new Promise((resolve, reject) => {
        server.once("listening", resolve);
        server.once("error", reject);
    });
    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
    if (server) {
        await new Promise((resolve, reject) => {
            server.close(error => error ? reject(error) : resolve());
        });
    }
});

test("login issues an HTTP-only session and protects API routes", async () => {
    const unauthenticated = await fetch(`${baseUrl}/api/students`);
    assert.equal(unauthenticated.status, 401);

    const invalidLogin = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            email: "wrong@example.test",
            password: process.env.ADMIN_PASSWORD
        })
    });
    assert.equal(invalidLogin.status, 401);

    const login = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            email: "test.admin@example.test",
            password: process.env.ADMIN_PASSWORD
        })
    });
    assert.equal(login.status, 200);

    const loginBody = await login.json();
    assert.deepEqual(loginBody.user, {
        email: "test.admin@example.test",
        role: "admin"
    });

    const setCookie = login.headers.get("set-cookie");
    assert.match(setCookie, /HttpOnly/i);
    assert.match(setCookie, /SameSite=Lax/i);
    const sessionCookie = setCookie.split(";")[0];

    const currentUser = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { Cookie: sessionCookie }
    });
    assert.equal(currentUser.status, 200);
    assert.equal((await currentUser.json()).user.email, "test.admin@example.test");

    const protectedRoute = await fetch(`${baseUrl}/api/test/protected`, {
        headers: { Cookie: sessionCookie }
    });
    assert.equal(protectedRoute.status, 200);

    const logout = await fetch(`${baseUrl}/api/auth/logout`, {
        method: "POST",
        headers: { Cookie: sessionCookie }
    });
    assert.equal(logout.status, 200);
    assert.match(logout.headers.get("set-cookie"), /Expires=/i);

    const afterLogout = await fetch(`${baseUrl}/api/test/protected`);
    assert.equal(afterLogout.status, 401);
});

test("daily attendance loads students and saves marked or cleared statuses", async () => {
    const studentIds = [
        "64b000000000000000000001",
        "64b000000000000000000002"
    ];
    const sampleStudents = [
        {
            _id: studentIds[0],
            studentId: "STU001",
            fullName: "Aster Student",
            department: "Science",
            year: 2
        },
        {
            _id: studentIds[1],
            studentId: "STU002",
            fullName: "Bekele Student",
            department: "Arts",
            year: 1
        }
    ];
    const oldStudentFind = Student.find;
    const oldAttendanceFind = Attendance.find;
    const oldBulkWrite = Attendance.bulkWrite;
    let capturedOperations = [];

    const queryFor = (data) => ({
        select() { return this; },
        sort() { return this; },
        lean: async () => data
    });

    Student.find = () => queryFor(sampleStudents);
    Attendance.find = () => queryFor([
        { student: studentIds[1], status: "Late" }
    ]);
    Attendance.bulkWrite = async operations => {
        capturedOperations = operations;
        return { modifiedCount: operations.length };
    };

    try {
        const login = await fetch(`${baseUrl}/api/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                email: "test.admin@example.test",
                password: process.env.ADMIN_PASSWORD
            })
        });
        const cookie = login.headers.get("set-cookie").split(";")[0];
        const headers = { Cookie: cookie };

        const daily = await fetch(
            `${baseUrl}/api/attendance?date=2026-12-06`,
            { headers }
        );
        assert.equal(daily.status, 200);
        const dailyBody = await daily.json();
        assert.deepEqual(dailyBody.data.map(record => record.status), [
            "Not marked",
            "Late"
        ]);

        const invalidDate = await fetch(
            `${baseUrl}/api/attendance?date=2026-02-31`,
            { headers }
        );
        assert.equal(invalidDate.status, 400);

        const save = await fetch(`${baseUrl}/api/attendance`, {
            method: "PUT",
            headers: { ...headers, "Content-Type": "application/json" },
            body: JSON.stringify({
                date: "2026-12-06",
                records: [
                    { studentId: studentIds[0], status: "Present" },
                    { studentId: studentIds[1], status: "Not marked" }
                ]
            })
        });
        assert.equal(save.status, 200);
        assert.equal(capturedOperations.length, 2);
        assert.equal(
            capturedOperations[0].updateOne.update.$set.status,
            "Present"
        );
        assert.equal(
            capturedOperations[0].updateOne.update.$set.markedBy,
            "test.admin@example.test"
        );
        assert.equal(
            capturedOperations[1].deleteOne.filter.date,
            "2026-12-06"
        );
    } finally {
        Student.find = oldStudentFind;
        Attendance.find = oldAttendanceFind;
        Attendance.bulkWrite = oldBulkWrite;
    }
});

test("SMS messages can be queued for students with phone numbers", async () => {
    const studentId = "64b000000000000000000003";
    const student = {
        _id: studentId,
        fullName: "Dawit Student",
        phone: "+15550102030"
    };
    const oldStudentFind = Student.find;
    const oldMessageFind = SmsMessage.find;
    const oldMessageCreate = SmsMessage.create;
    let createdMessage;

    const queryFor = (data) => ({
        select() { return this; },
        sort() { return this; },
        limit() { return this; },
        lean: async () => data
    });

    Student.find = () => queryFor([student]);
    SmsMessage.find = () => queryFor(createdMessage ? [createdMessage] : []);
    SmsMessage.create = async data => {
        createdMessage = {
            _id: "64b000000000000000000099",
            ...data,
            createdAt: "2026-12-06T00:00:00.000Z"
        };
        return createdMessage;
    };

    try {
        const login = await fetch(`${baseUrl}/api/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                email: "test.admin@example.test",
                password: process.env.ADMIN_PASSWORD
            })
        });
        const cookie = login.headers.get("set-cookie").split(";")[0];

        const queued = await fetch(`${baseUrl}/api/messages`, {
            method: "POST",
            headers: {
                Cookie: cookie,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                text: "School opens tomorrow",
                studentIds: [studentId]
            })
        });
        assert.equal(queued.status, 201);
        const queuedBody = await queued.json();
        assert.match(queuedBody.message, /not been delivered/i);
        assert.equal(queuedBody.data.recipients[0].phone, student.phone);
        assert.equal(queuedBody.data.recipients[0].status, "Queued");
        assert.equal(queuedBody.data.createdBy, "test.admin@example.test");

        const outbox = await fetch(`${baseUrl}/api/messages`, {
            headers: { Cookie: cookie }
        });
        assert.equal(outbox.status, 200);
        assert.equal((await outbox.json()).data.length, 1);

        Student.find = () => queryFor([{ ...student, phone: "" }]);
        const missingPhone = await fetch(`${baseUrl}/api/messages`, {
            method: "POST",
            headers: {
                Cookie: cookie,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                text: "School opens tomorrow",
                studentIds: [studentId]
            })
        });
        assert.equal(missingPhone.status, 400);

        const oldFindByIdAndDelete = SmsMessage.findByIdAndDelete;
        SmsMessage.findByIdAndDelete = async id => (
            id === studentId
                ? null
                : createdMessage
        );
        try {
            const deleted = await fetch(`${baseUrl}/api/messages/64b000000000000000000099`, {
                method: "DELETE",
                headers: { Cookie: cookie }
            });
            assert.equal(deleted.status, 200);
        } finally {
            SmsMessage.findByIdAndDelete = oldFindByIdAndDelete;
        }
    } finally {
        Student.find = oldStudentFind;
        SmsMessage.find = oldMessageFind;
        SmsMessage.create = oldMessageCreate;
    }
});
