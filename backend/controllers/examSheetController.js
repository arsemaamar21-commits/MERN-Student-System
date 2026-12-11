const path = require("path");
const fs = require("fs");
const ExamSheet = require("../models/ExamSheet");

const uploadExamSheet = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please select an exam sheet file"
            });
        }

        const { title, subject } = req.body || {};

        if (
            typeof title !== "string" || !title.trim() ||
            typeof subject !== "string" || !subject.trim()
        ) {
            fs.unlink(req.file.path, () => {});
            return res.status(400).json({
                success: false,
                message: "Title and subject are required"
            });
        }

        const sheet = await ExamSheet.create({
            title: title.trim(),
            subject: subject.trim(),
            originalName: req.file.originalname,
            storedName: req.file.filename,
            mimeType: req.file.mimetype,
            size: req.file.size,
            uploadedBy: req.auth.email
        });

        return res.status(201).json({
            success: true,
            message: "Exam sheet uploaded successfully",
            sheet
        });
    } catch (error) {
        if (req.file?.path) {
            fs.unlink(req.file.path, () => {});
        }
        console.error("Exam Sheet Upload Error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Unable to upload exam sheet"
        });
    }
};

const getExamSheets = async (req, res) => {
    try {
        const sheets = await ExamSheet.find()
            .select("-storedName -uploadedBy -__v")
            .sort({ createdAt: -1 })
            .lean();

        return res.json({ success: true, sheets });
    } catch (error) {
        console.error("Get Exam Sheets Error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Unable to load exam sheets"
        });
    }
};

const viewExamSheet = async (req, res) => {
    try {
        const sheet = await ExamSheet.findById(req.params.id);

        if (!sheet) {
            return res.status(404).json({
                success: false,
                message: "Exam sheet not found"
            });
        }

        const filePath = path.resolve(
            __dirname,
            "../uploads/exam-sheets",
            sheet.storedName
        );

        if (!fs.existsSync(filePath)) {
            return res.status(404).json({
                success: false,
                message: "Exam sheet file is missing from storage"
            });
        }

        res.setHeader("Content-Type", sheet.mimeType);
        res.setHeader(
            "Content-Disposition",
            `inline; filename*=UTF-8''${encodeURIComponent(sheet.originalName)}`
        );

        return res.sendFile(filePath);
    } catch (error) {
        console.error("View Exam Sheet Error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Unable to open exam sheet"
        });
    }
};

const downloadExamSheet = async (req, res) => {
    try {
        const sheet = await ExamSheet.findById(req.params.id);

        if (!sheet) {
            return res.status(404).json({
                success: false,
                message: "Exam sheet not found"
            });
        }

        const filePath = path.resolve(
            __dirname,
            "../uploads/exam-sheets",
            sheet.storedName
        );

        if (!fs.existsSync(filePath)) {
            return res.status(404).json({
                success: false,
                message: "Exam sheet file is missing from storage"
            });
        }

        return res.download(filePath, sheet.originalName);
    } catch (error) {
        console.error("Download Exam Sheet Error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Unable to download exam sheet"
        });
    }
};

module.exports = {
    uploadExamSheet,
    getExamSheets,
    viewExamSheet,
    downloadExamSheet
};
