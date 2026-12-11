const mongoose = require("mongoose");

const examSheetSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 150
        },
        subject: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },
        originalName: {
            type: String,
            required: true
        },
        storedName: {
            type: String,
            required: true,
            unique: true
        },
        mimeType: {
            type: String,
            required: true
        },
        size: {
            type: Number,
            required: true
        },
        uploadedBy: {
            type: String,
            required: true
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("ExamSheet", examSheetSchema);
