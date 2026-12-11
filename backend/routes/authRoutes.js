const express = require("express");
const { ipKeyGenerator, rateLimit } = require("express-rate-limit");
const {
    completeStudentPasswordSetup,
    getCurrentUser,
    login,
    logout,
    requestStudentPasswordCode,
    studentLogin
} = require("../controllers/authController");
const requireAuth = require("../middleware/requireAuth");

const router = express.Router();

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many login attempts. Please wait before trying again."
    }
});

const studentLoginLimiter = rateLimit({
    windowMs: 2 * 60 * 1000,
    limit: 5,
    keyGenerator: req => {
        const studentId = typeof req.body?.studentId === "string"
            ? req.body.studentId.trim().toUpperCase().slice(0, 100)
            : "";
        return `${ipKeyGenerator(req.ip)}:${studentId || "missing-student-id"}`;
    },
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many attempts for this student ID."
    }
});

const studentLoginIpLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 50,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many student login attempts from this network. Please wait before trying again."
    }
});

const passwordSetupLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many password setup attempts. Please wait before trying again."
    }
});

router.post("/login", loginLimiter, login);
router.post("/student/login", studentLoginIpLimiter, studentLoginLimiter, studentLogin);
router.post("/student/password/request-code", passwordSetupLimiter, requestStudentPasswordCode);
router.post("/student/password/complete", passwordSetupLimiter, completeStudentPasswordSetup);
router.get("/me", requireAuth, getCurrentUser);
router.post("/logout", logout);

module.exports = router;
