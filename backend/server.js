
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const cookieParser = require("cookie-parser");
require("dotenv").config();
const studentRoutes = require("./routes/studentRoutes");
const authRoutes = require("./routes/authRoutes");
const attendanceRoutes = require("./routes/attendanceRoutes");
const smsRoutes = require("./routes/smsRoutes");
const examSheetRoutes = require("./routes/examSheetRoutes");
const requireAuth = require("./middleware/requireAuth");
const requireAdmin = require("./middleware/requireAdmin");

const app = express();
const allowedOrigins = (
    process.env.CLIENT_URL ||
    "http://localhost:5173,http://127.0.0.1:5173"
).split(",").map(origin => origin.trim()).filter(Boolean);

// Middleware
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());

// Home route
app.get("/", (req, res) => {
    res.send("Student Management System API is running!");
});

// Health check
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "Backend API is working"
    });
});
app.use("/api/auth", authRoutes);
app.use("/api/students", requireAuth, requireAdmin, studentRoutes);
app.use("/api/attendance", requireAuth, requireAdmin, attendanceRoutes);
app.use("/api/messages", requireAuth, requireAdmin, smsRoutes);
app.use("/api/exam-sheets", requireAuth, examSheetRoutes);

if (require.main === module) {
    if (!process.env.MONGO_URI) {
        throw new Error("Set MONGO_URI in backend/.env");
    }

    mongoose.connect(process.env.MONGO_URI)
        .then(() => {
            console.log("MongoDB Connected Successfully!");

            const PORT = process.env.PORT || 5000;

            app.listen(PORT, () => {
                console.log(`Server running on port ${PORT}`);
            });
        })
        .catch((error) => {
            console.error("MongoDB Connection Failed:", error.message);
            process.exit(1);
        });
}

module.exports = app;

