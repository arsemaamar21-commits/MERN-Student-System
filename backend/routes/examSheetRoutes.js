
const express = require("express");
const multer = require("multer");
const path = require("path");
const crypto = require("crypto");
const fs = require("fs");

const {
    uploadExamSheet,
    getExamSheets,
    viewExamSheet,
    downloadExamSheet
} = require("../controllers/examSheetController");

const requireAdmin = require("../middleware/requireAdmin");

const router = express.Router();

// Exam sheets upload directory
const uploadDirectory = path.resolve(
    __dirname,
    "../uploads/exam-sheets"
);

// Create directory if it does not exist
fs.mkdirSync(uploadDirectory, { recursive: true });

// Allowed file extensions and MIME types
const allowedTypes = {
    ".pdf": ["application/pdf"],
    ".doc": ["application/msword"],
    ".docx": ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
    ".xls": ["application/vnd.ms-excel"],
    ".xlsx": ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
    ".ppt": ["application/vnd.ms-powerpoint"],
    ".pptx": ["application/vnd.openxmlformats-officedocument.presentationml.presentation"],
    ".jpg": ["image/jpeg"],
    ".jpeg": ["image/jpeg"],
    ".png": ["image/png"]
};

// File storage configuration
const storage = multer.diskStorage({
    destination: (req, file, callback) => {
        callback(null, uploadDirectory);
    },

    filename: (req, file, callback) => {
        const extension = path.extname(file.originalname).toLowerCase();

        callback(
            null,
            `${crypto.randomUUID()}${extension}`
        );
    }
});

// Upload configuration
const upload = multer({
    storage,

    limits: {
        fileSize: 10 * 1024 * 1024
    },

    fileFilter: (req, file, callback) => {
        const extension = path.extname(file.originalname).toLowerCase();

        const validMimeTypes = allowedTypes[extension];

        if (
            !validMimeTypes ||
            !validMimeTypes.includes(file.mimetype)
        ) {
            return callback(
                new Error(
                    "Unsupported file type. Upload PDF, Word, Excel, PowerPoint, JPG or PNG."
                )
            );
        }

        callback(null, true);
    }
});

// GET: List all uploaded exam sheets
router.get("/", getExamSheets);

// POST: Upload exam sheet (Admin only)
router.post(
    "/",
    requireAdmin,
    upload.single("file"),
    uploadExamSheet
);

// GET: View exam sheet
router.get("/:id/view", viewExamSheet);

// GET: Download exam sheet
router.get("/:id/download", downloadExamSheet);

module.exports = router;
