const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");

process.env.ADMIN_EMAIL = "Test.Admin@example.test";
process.env.ADMIN_PASSWORD = "Strong-test-password-2026";
process.env.JWT_SECRET = "test-secret-with-more-than-thirty-two-bytes";

const emailService = require("../services/emailService");
let sentCode;
let sentTo;
let examSheetSelection;
emailService.isStudentEmailConfigured = () => true;
emailService.sendStudentSetupCode = async (email, code) => {
    sentTo = email;
    sentCode = code;
};

const app = require("../server");
const ExamSheet = require("../models/ExamSheet");
const Student = require("../models/Student");
const originals = {
    findOne: Student.findOne,
    findOneAndUpdate: Student.findOneAndUpdate,
    updateOne: Student.updateOne,
    findExamSheets: ExamSheet.find
};

const student = {
    _id: "64b000000000000000000010",
    studentId: "STU001",
    fullName: "Test Student",
    email: "student@example.test",
    status: "Active",
    setupOtpAttempts: 0,
    async save() {}
};

let server;
let baseUrl;

before(async () => {
    Student.findOne = filter => ({
        select: async () => (
            filter.studentId === student.studentId &&
            (!filter.status || filter.status === student.status)
                ? student
                : null
        )
    });
    Student.updateOne = async (filter, update) => {
        assert.equal(filter._id, student._id);
        if (update.$inc?.setupOtpAttempts) {
            student.setupOtpAttempts += update.$inc.setupOtpAttempts;
        }
        return { modifiedCount: 1 };
    };
    Student.findOneAndUpdate = async (filter, update) => {
        if (
            filter._id !== student._id ||
            filter.setupOtpHash !== student.setupOtpHash ||
            filter.setupOtpAttempts.$lt <= student.setupOtpAttempts
        ) {
            return null;
        }
        student.passwordHash = update.$set.passwordHash;
        delete student.setupOtpHash;
        delete student.setupOtpExpiresAt;
        delete student.setupOtpAttempts;
        delete student.setupOtpSentAt;
        return student;
    };
    ExamSheet.find = () => ({
        select(fields) {
            examSheetSelection = fields;
            return this;
        },
        sort() { return this; },
        lean: async () => [{
            _id: "64b000000000000000000011",
            title: "Mathematics Final",
            subject: "Mathematics",
            originalName: "mathematics-final.pdf",
            createdAt: new Date("2026-12-01T00:00:00Z")
        }]
    });

    server = app.listen(0, "127.0.0.1");
    await new Promise((resolve, reject) => {
        server.once("listening", resolve);
        server.once("error", reject);
    });
    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
    Student.findOne = originals.findOne;
    Student.findOneAndUpdate = originals.findOneAndUpdate;
    Student.updateOne = originals.updateOne;
    ExamSheet.find = originals.findExamSheets;
    if (server) {
        await new Promise((resolve, reject) => {
            server.close(error => error ? reject(error) : resolve());
        });
    }
});

test("students set up passwords by email code, sign in, and cannot use admin APIs", async () => {
    const requestCode = await fetch(`${baseUrl}/api/auth/student/password/request-code`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId: "stu001" })
    });
    assert.equal(requestCode.status, 202);
    assert.equal(sentTo, student.email);
    assert.match(sentCode, /^\d{6}$/);
    assert.equal((await requestCode.json()).message.includes(sentCode), false);
    assert.equal(student.setupOtpHash.length, 64);

    const wrongCode = await fetch(`${baseUrl}/api/auth/student/password/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            studentId: student.studentId,
            code: "000000",
            password: "student-new-password"
        })
    });
    assert.equal(wrongCode.status, 400);
    assert.equal(student.setupOtpAttempts, 1);

    const completeSetup = await fetch(`${baseUrl}/api/auth/student/password/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            studentId: student.studentId,
            code: sentCode,
            password: "student-new-password"
        })
    });
    assert.equal(completeSetup.status, 200);
    assert.equal((await completeSetup.json()).user.role, "student");
    assert.match(completeSetup.headers.get("set-cookie"), /HttpOnly/i);
    const sessionCookie = completeSetup.headers.get("set-cookie").split(";")[0];

    const studentLogin = await fetch(`${baseUrl}/api/auth/student/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            studentId: student.studentId.toLowerCase(),
            password: "student-new-password"
        })
    });
    assert.equal(studentLogin.status, 200);
    assert.equal((await studentLogin.json()).user.studentId, student.studentId);

    const currentUser = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { Cookie: sessionCookie }
    });
    assert.equal(currentUser.status, 200);
    assert.equal((await currentUser.json()).user.role, "student");

    const examSheets = await fetch(`${baseUrl}/api/exam-sheets`, {
        headers: { Cookie: sessionCookie }
    });
    assert.equal(examSheets.status, 200);
    const examSheetBody = await examSheets.json();
    assert.equal(examSheetBody.sheets[0].title, "Mathematics Final");
    assert.equal("uploadedBy" in examSheetBody.sheets[0], false);
    assert.equal("storedName" in examSheetBody.sheets[0], false);
    assert.match(examSheetSelection, /-uploadedBy/);
    assert.match(examSheetSelection, /-storedName/);

    const studentsAdminApi = await fetch(`${baseUrl}/api/students`, {
        headers: { Cookie: sessionCookie }
    });
    assert.equal(studentsAdminApi.status, 403);

    const uploadExamSheet = await fetch(`${baseUrl}/api/exam-sheets`, {
        method: "POST",
        headers: { Cookie: sessionCookie }
    });
    assert.equal(uploadExamSheet.status, 403);

    const attendanceApi = await fetch(`${baseUrl}/api/attendance`, {
        headers: { Cookie: sessionCookie }
    });
    assert.equal(attendanceApi.status, 403);

    const adminLogin = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            email: "test.admin@example.test",
            password: process.env.ADMIN_PASSWORD
        })
    });
    assert.equal(adminLogin.status, 200);
    const adminCookie = adminLogin.headers.get("set-cookie").split(";")[0];
    const adminUpload = await fetch(`${baseUrl}/api/exam-sheets`, {
        method: "POST",
        headers: { Cookie: adminCookie }
    });
    assert.equal(adminUpload.status, 400);
});

test("student login cooldown is scoped to the student ID and expires quickly", async () => {
    const attemptLogin = studentId => fetch(`${baseUrl}/api/auth/student/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, password: "invalid-password" })
    });

    for (let attempt = 0; attempt < 5; attempt += 1) {
        const response = await attemptLogin("BLOCKED001");
        assert.equal(response.status, 401);
    }

    const blockedStudent = await attemptLogin("BLOCKED001");
    assert.equal(blockedStudent.status, 429);
    assert.ok(Number(blockedStudent.headers.get("retry-after")) <= 120);
    assert.match((await blockedStudent.json()).message, /student ID/i);

    const otherStudent = await attemptLogin("OTHER001");
    assert.equal(otherStudent.status, 401);
});
