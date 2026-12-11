const bcrypt = require("bcryptjs");

const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const adminPassword = process.env.ADMIN_PASSWORD;
const jwtSecret = process.env.JWT_SECRET;

if (!adminEmail || !adminPassword || !jwtSecret) {
    throw new Error("Set ADMIN_EMAIL, ADMIN_PASSWORD, and JWT_SECRET in backend/.env");
}

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) {
    throw new Error("ADMIN_EMAIL must be a valid email address");
}

const adminPasswordBytes = Buffer.byteLength(adminPassword, "utf8");

if (adminPasswordBytes < 9 || adminPasswordBytes > 72) {
    throw new Error("ADMIN_PASSWORD must be between 9 and 72 bytes");
}

if (Buffer.byteLength(jwtSecret, "utf8") < 32) {
    throw new Error("JWT_SECRET must be at least 32 bytes");
}

const sessionDurationMs = 8 * 60 * 60 * 1000;
const cookieName = "sms_session";
const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api",
    maxAge: sessionDurationMs
};

module.exports = {
    adminEmail,
    adminPasswordHash: bcrypt.hashSync(adminPassword, 12),
    cookieName,
    cookieOptions,
    jwtSecret,
    sessionDurationMs
};
