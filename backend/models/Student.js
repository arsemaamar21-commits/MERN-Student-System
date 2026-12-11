
const mongoose = require("mongoose");

// Student Schema
const studentSchema = new mongoose.Schema(
    {
        studentId: {
            type: String,
            required: [true, "Student ID is required"],
            unique: true,
            trim: true,
            uppercase: true
        },

        fullName: {
            type: String,
            required: [true, "Full name is required"],
            trim: true
        },

        email: {
            type: String,
            trim: true,
            lowercase: true
        },

        department: {
            type: String,
            required: [true, "Department is required"],
            trim: true
        },

        year: {
            type: Number,
            required: [true, "Academic year is required"],
            min: [1, "Academic year must be at least 1"]
        },

        phone: {
            type: String,
            trim: true
        },

        passwordHash: {
            type: String,
            select: false
        },

        setupOtpHash: {
            type: String,
            select: false
        },

        setupOtpExpiresAt: {
            type: Date,
            select: false
        },

        setupOtpAttempts: {
            type: Number,
            default: 0,
            select: false
        },

        setupOtpSentAt: {
            type: Date,
            select: false
        },

        status: {
            type: String,
            enum: ["Active", "Inactive"],
            default: "Active"
        }
    },
    {
        timestamps: true
    }
);

// Create Student Model
const Student = mongoose.model("Student", studentSchema);

// Export Student Model
module.exports = Student;
