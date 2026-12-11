const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema(
    {
        student: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Student",
            required: true
        },
        date: {
            type: String,
            required: true,
            match: /^\d{4}-\d{2}-\d{2}$/
        },
        status: {
            type: String,
            enum: ["Present", "Absent", "Late", "Excused"],
            required: true
        },
        markedBy: {
            type: String,
            required: true,
            trim: true,
            lowercase: true
        }
    },
    { timestamps: true }
);

attendanceSchema.index({ date: 1, student: 1 }, { unique: true });

module.exports = mongoose.model("Attendance", attendanceSchema);
