
const express = require("express");

const router = express.Router();

// Import student controller functions
const {
    addStudent,
    getStudents,
    getStudentById,
    updateStudent,
    deleteStudent,
    searchStudents
} = require("../controllers/studentController");

// Add a new student
router.post("/", addStudent);

// Get all students
router.get("/", getStudents);

// Search students (must come before /:id)
router.get("/search", searchStudents);

// Get one student by MongoDB ID
router.get("/:id", getStudentById);

// Update student
router.put("/:id", updateStudent);

// Delete student
router.delete("/:id", deleteStudent);

// Export router ONLY
module.exports = router;
