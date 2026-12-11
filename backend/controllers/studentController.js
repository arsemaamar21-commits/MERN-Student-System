
const mongoose = require("mongoose");
const Student = require("../models/Student");

// 1. Add Student
const addStudent = async (req, res) => {
    try {
        const allowedFields = [
            "studentId",
            "fullName",
            "email",
            "department",
            "year",
            "phone",
            "status"
        ];
        const studentData = {};

        allowedFields.forEach(field => {
            if (req.body[field] !== undefined) {
                studentData[field] = req.body[field];
            }
        });

        if (
            typeof studentData.email !== "string" ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(studentData.email.trim())
        ) {
            return res.status(400).json({
                success: false,
                message: "A valid student email is required for password setup"
            });
        }

        const student = await Student.create(studentData);

        res.status(201).json({
            success: true,
            message: "Student added successfully",
            data: student
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Student ID already exists"
            });
        }

        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: "Validation failed",
                errors: Object.values(error.errors).map(err => err.message)
            });
        }

        res.status(500).json({
            success: false,
            message: "Failed to add student",
            error: error.message
        });
    }
};

// 2. Get All Students
const getStudents = async (req, res) => {
    try {
        const students = await Student.find().sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: students.length,
            data: students
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to retrieve students",
            error: error.message
        });
    }
};

// 3. Get Student By ID
const getStudentById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid student ID format"
            });
        }

        const student = await Student.findById(id);

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        res.status(200).json({
            success: true,
            data: student
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to retrieve student",
            error: error.message
        });
    }
};

// 4. Update Student
const updateStudent = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid student ID format"
            });
        }

        const allowedFields = [
            "studentId",
            "fullName",
            "email",
            "department",
            "year",
            "phone",
            "status"
        ];

        const updates = {};

        allowedFields.forEach(field => {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        });

        const student = await Student.findByIdAndUpdate(
            id,
            updates,
            {
                new: true,
                runValidators: true
            }
        );

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Student updated successfully",
            data: student
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Student ID already exists"
            });
        }

        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// 5. Delete Student
const deleteStudent = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid student ID format"
            });
        }

        const student = await Student.findByIdAndDelete(id);

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Student deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to delete student",
            error: error.message
        });
    }
};

// 6. Search Students by Name or Student ID
const searchStudents = async (req, res) => {
    try {
        const { q } = req.query;

        if (!q || !q.trim()) {
            return res.status(400).json({
                success: false,
                message: "Please provide a search keyword"
            });
        }

        const keyword = q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

        const students = await Student.find({
            $or: [
                { fullName: { $regex: keyword, $options: "i" } },
                { studentId: { $regex: keyword, $options: "i" } }
            ]
        });

        res.status(200).json({
            success: true,
            count: students.length,
            data: students
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Student search failed",
            error: error.message
        });
    }
};

// Export all controller functions
module.exports = {
    addStudent,
    getStudents,
    getStudentById,
    updateStudent,
    deleteStudent,
    searchStudents
};

