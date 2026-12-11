const mongoose = require("mongoose");
const SmsMessage = require("../models/SmsMessage");
const Student = require("../models/Student");

const sendViaAfricaIsTalking = async (text, recipients) => {
    const username = process.env.AFRICAS_TALKING_USERNAME?.trim();
    const apiKey = process.env.AFRICAS_TALKING_API_KEY?.trim();

    if (!username || !apiKey) {
        return {
            configured: false,
            recipientStatuses: recipients.map(() => "Queued")
        };
    }

    const params = new URLSearchParams({
        username,
        to: recipients.map(recipient => recipient.phone).join(","),
        message: text
    });

    if (process.env.AFRICAS_TALKING_SENDER_ID?.trim()) {
        params.set("from", process.env.AFRICAS_TALKING_SENDER_ID.trim());
    }

    try {
        const response = await fetch(
            "https://api.africastalking.com/version1/messaging",
            {
                method: "POST",
                headers: {
                    Accept: "application/json",
                    "ApiKey": apiKey,
                    "Content-Type": "application/x-www-form-urlencoded"
                },
                body: params
            }
        );
        const body = await response.json();

        if (!response.ok) {
            throw new Error(body?.SMSMessageData?.Message || "Africa's Talking rejected the request");
        }

        const providerRecipients = body?.SMSMessageData?.Recipients || [];
        const recipientStatuses = recipients.map(recipient => {
            const providerRecipient = providerRecipients.find(
                item => item.number === recipient.phone
            );
            return [100, 101].includes(Number(providerRecipient?.statusCode))
                ? "Sent"
                : "Failed";
        });

        return {
            configured: true,
            recipientStatuses
        };
    } catch (error) {
        console.error("Africa's Talking delivery failed:", error.message);
        return {
            configured: true,
            error: error.message,
            recipientStatuses: recipients.map(() => "Failed")
        };
    }
};

const getOutbox = async (req, res) => {
    try {
        const messages = await SmsMessage.find()
            .sort({ createdAt: -1 })
            .limit(50)
            .lean();

        res.status(200).json({
            success: true,
            data: messages
        });
    } catch (error) {
        console.error("Failed to load SMS outbox:", error);
        res.status(500).json({
            success: false,
            message: "Failed to load the SMS outbox"
        });
    }
};

const queueMessage = async (req, res) => {
    const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
    const { studentIds } = req.body || {};

    if (!text || text.length > 500) {
        return res.status(400).json({
            success: false,
            message: "Message text must be between 1 and 500 characters"
        });
    }

    if (!Array.isArray(studentIds) || studentIds.length === 0 || studentIds.length > 5000) {
        return res.status(400).json({
            success: false,
            message: "Select between 1 and 5000 students"
        });
    }

    const uniqueIds = new Set(studentIds);
    if (
        uniqueIds.size !== studentIds.length ||
        studentIds.some(id => typeof id !== "string" || !mongoose.isValidObjectId(id))
    ) {
        return res.status(400).json({
            success: false,
            message: "Student selections must contain unique valid IDs"
        });
    }

    try {
        const students = await Student.find({ _id: { $in: [...uniqueIds] } })
            .select("fullName phone")
            .lean();

        if (students.length !== uniqueIds.size) {
            return res.status(400).json({
                success: false,
                message: "One or more selected students could not be found"
            });
        }

        if (students.some(student => !student.phone?.trim())) {
            return res.status(400).json({
                success: false,
                message: "Add phone numbers to all selected students before queuing a message"
            });
        }

        const recipientRecords = students.map(student => ({
            student: student._id,
            fullName: student.fullName,
            phone: student.phone.trim()
        }));
        const delivery = await sendViaAfricaIsTalking(text, recipientRecords);

        const message = await SmsMessage.create({
            text,
            createdBy: req.auth.email,
            recipients: recipientRecords.map((recipient, index) => ({
                ...recipient,
                status: delivery.recipientStatuses[index] || "Queued"
            }))
        });

        res.status(201).json({
            success: true,
            message: delivery.configured
                ? delivery.error
                    ? `Delivery failed: ${delivery.error}`
                    : "Message sent through Africa's Talking."
                : "Message added to the outbox. Africa's Talking is not configured, so it has not been delivered.",
            data: message
        });
    } catch (error) {
        console.error("Failed to queue SMS message:", error);
        res.status(500).json({
            success: false,
            message: "Failed to queue the SMS message"
        });
    }
};

const deleteMessage = async (req, res) => {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({
            success: false,
            message: "Invalid message ID"
        });
    }

    try {
        const message = await SmsMessage.findByIdAndDelete(id);

        if (!message) {
            return res.status(404).json({
                success: false,
                message: "Message not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Message removed from the outbox"
        });
    } catch (error) {
        console.error("Failed to delete SMS message:", error);
        res.status(500).json({
            success: false,
            message: "Failed to remove the message"
        });
    }
};

module.exports = { getOutbox, queueMessage, deleteMessage };
