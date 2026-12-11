
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Student = require("../models/Student");
const {
    isStudentEmailConfigured,
    sendStudentSetupCode
} = require("../services/emailService");

const {
    adminEmail,
    adminPasswordHash,
    cookieName,
    cookieOptions,
    jwtSecret,
    sessionDurationMs
} = require("../config/auth");

const studentSession = (student, res) => {
    const user = {
        role: "student",
        studentId: student.studentId,
        name: student.fullName
    };
    const token = jwt.sign(
        {
            role: user.role,
            studentId: user.studentId,
            name: user.name,
            studentObjectId: String(student._id)
        },
        jwtSecret,
        {
            expiresIn: sessionDurationMs / 1000,
            issuer: "student-management-system"
        }
    );

    res.cookie(cookieName, token, cookieOptions);
    return user;
};

const setupCodeDigest = (studentId, code) => crypto
    .createHmac("sha256", jwtSecret)
    .update(`${studentId}:${code}`)
    .digest("hex");

// ADMIN LOGIN
const login = async (req, res) => {
    try {
        const { email, password } = req.body || {};

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        const passwordMatches = await bcrypt.compare(
            password,
            adminPasswordHash
        );

        if (
            email.trim().toLowerCase() !== adminEmail ||
            !passwordMatches
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        const token = jwt.sign(
            {
                email: adminEmail,
                role: "admin"
            },
            jwtSecret,
            {
                expiresIn: sessionDurationMs / 1000,
                issuer: "student-management-system"
            }
        );

        res.cookie(cookieName, token, cookieOptions);

        return res.status(200).json({
            success: true,
            message: "Login successful",
            user: {
                email: adminEmail,
                role: "admin"
            }
        });

    } catch (error) {
        console.error("Login Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to process login"
        });
    }
};

const studentLogin = async (req, res) => {
    try {
        const { studentId, password } = req.body || {};

        if (
            typeof studentId !== "string" ||
            typeof password !== "string" ||
            !studentId.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Student ID and password are required"
            });
        }

        const student = await Student.findOne({
            studentId: studentId.trim().toUpperCase()
        }).select("+passwordHash");

        if (
            !student ||
            student.status === "Inactive" ||
            !student.passwordHash ||
            !(await bcrypt.compare(password, student.passwordHash))
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid student ID or password"
            });
        }

        const user = studentSession(student, res);
        return res.status(200).json({
            success: true,
            message: "Login successful",
            user
        });
    } catch (error) {
        console.error("Student Login Error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Unable to process student login"
        });
    }
};

const requestStudentPasswordCode = async (req, res) => {
    const studentId = typeof req.body?.studentId === "string"
        ? req.body.studentId.trim().toUpperCase()
        : "";

    if (!studentId) {
        return res.status(400).json({
            success: false,
            message: "Student ID is required"
        });
    }

    if (!isStudentEmailConfigured()) {
        return res.status(503).json({
            success: false,
            message: "Student email verification is not configured. Contact the administrator."
        });
    }

    try {
        const student = await Student.findOne({
            studentId
        }).select(
            "+setupOtpHash +setupOtpExpiresAt +setupOtpAttempts +setupOtpSentAt"
        );

        if (
            student &&
            student.status !== "Inactive" &&
            student.email &&
            (!student.setupOtpSentAt ||
                Date.now() - student.setupOtpSentAt.getTime() >= 60_000)
        ) {
            const code = String(crypto.randomInt(100000, 1000000));
            const now = new Date();
            student.setupOtpHash = setupCodeDigest(studentId, code);
            student.setupOtpExpiresAt = new Date(now.getTime() + 10 * 60_000);
            student.setupOtpAttempts = 0;
            student.setupOtpSentAt = now;
            await student.save();

            try {
                await sendStudentSetupCode(student.email, code);
            } catch (error) {
                console.error("Student Setup Email Error:", error.message);
                await Student.updateOne(
                    { _id: student._id, setupOtpHash: student.setupOtpHash },
                    {
                        $unset: {
                            setupOtpHash: 1,
                            setupOtpExpiresAt: 1,
                            setupOtpAttempts: 1,
                            setupOtpSentAt: 1
                        }
                    }
                );
            }
        }

        // Keep this response identical for unknown IDs to prevent account enumeration.
        return res.status(202).json({
            success: true,
            message: "If the student ID is eligible, a verification code has been sent to the registered email."
        });
    } catch (error) {
        console.error("Student Setup Code Error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Unable to process password setup. Please try again."
        });
    }
};

const completeStudentPasswordSetup = async (req, res) => {
    const { studentId, code, password } = req.body || {};
    const normalizedStudentId = typeof studentId === "string"
        ? studentId.trim().toUpperCase()
        : "";

    if (
        !normalizedStudentId ||
        typeof code !== "string" ||
        !/^\d{6}$/.test(code) ||
        typeof password !== "string" ||
        Buffer.byteLength(password, "utf8") < 12 ||
        Buffer.byteLength(password, "utf8") > 72
    ) {
        return res.status(400).json({
            success: false,
            message: "Enter the student ID, six-digit code, and a password between 12 and 72 bytes."
        });
    }

    try {
        const student = await Student.findOne({
            studentId: normalizedStudentId
        }).select("+setupOtpHash +setupOtpExpiresAt +setupOtpAttempts");

        const now = new Date();
        if (
            !student?.setupOtpHash ||
            student.status === "Inactive" ||
            !student.setupOtpExpiresAt ||
            student.setupOtpExpiresAt <= now ||
            (student.setupOtpAttempts || 0) >= 5
        ) {
            return res.status(400).json({
                success: false,
                message: "The verification code is invalid or expired. Request a new code."
            });
        }

        const expectedDigest = Buffer.from(student.setupOtpHash, "hex");
        const suppliedDigest = Buffer.from(
            setupCodeDigest(normalizedStudentId, code),
            "hex"
        );
        if (!crypto.timingSafeEqual(expectedDigest, suppliedDigest)) {
            const nextAttempts = (student.setupOtpAttempts || 0) + 1;
            const update = nextAttempts >= 5
                ? {
                    $unset: {
                        setupOtpHash: 1,
                        setupOtpExpiresAt: 1,
                        setupOtpAttempts: 1,
                        setupOtpSentAt: 1
                    }
                }
                : { $inc: { setupOtpAttempts: 1 } };

            await Student.updateOne(
                {
                    _id: student._id,
                    status: { $ne: "Inactive" },
                    setupOtpHash: student.setupOtpHash,
                    setupOtpAttempts: { $lt: 5 }
                },
                update
            );
            return res.status(400).json({
                success: false,
                message: "The verification code is invalid or expired. Request a new code."
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);
        const updatedStudent = await Student.findOneAndUpdate(
            {
                _id: student._id,
                status: { $ne: "Inactive" },
                setupOtpHash: student.setupOtpHash,
                setupOtpExpiresAt: { $gt: now },
                setupOtpAttempts: { $lt: 5 }
            },
            {
                $set: { passwordHash },
                $unset: {
                    setupOtpHash: 1,
                    setupOtpExpiresAt: 1,
                    setupOtpAttempts: 1,
                    setupOtpSentAt: 1
                }
            },
            { new: true }
        );

        if (!updatedStudent) {
            return res.status(400).json({
                success: false,
                message: "The verification code is invalid or expired. Request a new code."
            });
        }

        const user = studentSession(updatedStudent, res);
        return res.status(200).json({
            success: true,
            message: "Password set successfully",
            user
        });
    } catch (error) {
        console.error("Student Password Setup Error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Unable to set the password. Please try again."
        });
    }
};

// GET CURRENT LOGGED-IN USER
const getCurrentUser = (req, res) => {
    if (req.auth.role === "student") {
        return res.status(200).json({
            success: true,
            user: {
                role: req.auth.role,
                studentId: req.auth.studentId,
                name: req.auth.name
            }
        });
    }

    return res.status(200).json({
        success: true,
        user: {
            email: req.auth.email,
            role: req.auth.role
        }
    });
};

// ADMIN LOGOUT
const logout = (req, res) => {
    const { maxAge, ...clearOptions } = cookieOptions;

    res.clearCookie(cookieName, clearOptions);

    return res.status(200).json({
        success: true,
        message: "Signed out successfully"
    });
};

// EXPORT FUNCTIONS
module.exports = {
    completeStudentPasswordSetup,
    getCurrentUser,
    login,
    logout,
    requestStudentPasswordCode,
    studentLogin
};
