const mongoose = require("mongoose");

const recipientSchema = new mongoose.Schema(
    {
        student: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Student",
            required: true
        },
        fullName: {
            type: String,
            required: true,
            trim: true
        },
        phone: {
            type: String,
            required: true,
            trim: true
        },
        status: {
            type: String,
            enum: ["Queued", "Sent", "Failed"],
            default: "Queued"
        }
    },
    { _id: false }
);

const smsMessageSchema = new mongoose.Schema(
    {
        text: {
            type: String,
            required: true,
            trim: true,
            maxlength: 500
        },
        recipients: {
            type: [recipientSchema],
            required: true,
            validate: {
                validator: recipients => recipients.length > 0,
                message: "At least one recipient is required"
            }
        },
        createdBy: {
            type: String,
            required: true,
            trim: true,
            lowercase: true
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("SmsMessage", smsMessageSchema);
