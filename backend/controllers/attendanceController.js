const mongoose = require("mongoose");
const Attendance = require("../models/Attendance");
const Student = require("../models/Student");

const allowedStatuses = new Set(["Present", "Absent", "Late", "Excused", "Not marked"]);

const isValidDate = (value) => {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

const getDailyAttendance = async (req, res) => {
    const { date } = req.query;

    if (!isValidDate(date)) {
        return res.status(400).json({
            success: false,
            message: "A valid attendance date in YYYY-MM-DD format is required"
        });
    }

    try {
        const [students, attendanceEntries] = await Promise.all([
            Student.find()
                .select("studentId fullName department year")
                .sort({ fullName: 1 })
                .lean(),
            Attendance.find({ date }).select("student status").lean()
        ]);

        const statusByStudent = new Map(
            attendanceEntries.map(entry => [String(entry.student), entry.status])
        );

        res.status(200).json({
            success: true,
            date,
            data: students.map(student => ({
                ...student,
                status: statusByStudent.get(String(student._id)) || "Not marked"
            }))
        });
    } catch (error) {
        console.error("Failed to load daily attendance:", error);
        res.status(500).json({
            success: false,
            message: "Failed to load attendance"
        });
    }
};

const saveDailyAttendance = async (req, res) => {
    const { date, records } = req.body || {};

    if (!isValidDate(date)) {
        return res.status(400).json({
            success: false,
            message: "A valid attendance date in YYYY-MM-DD format is required"
        });
    }

    if (!Array.isArray(records) || records.length > 5000) {
        return res.status(400).json({
            success: false,
            message: "Attendance records must be an array of up to 5000 students"
        });
    }

    const seenStudentIds = new Set();
    for (const record of records) {
        if (
            !record ||
            typeof record.studentId !== "string" ||
            !mongoose.isValidObjectId(record.studentId) ||
            !allowedStatuses.has(record.status) ||
            seenStudentIds.has(record.studentId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Each attendance record must have a unique student ID and valid status"
            });
        }

        seenStudentIds.add(record.studentId);
    }

    try {
        const studentIds = [...seenStudentIds];
        const students = studentIds.length
            ? await Student.find({ _id: { $in: studentIds } }).select("_id").lean()
            : [];

        if (students.length !== studentIds.length) {
            return res.status(400).json({
                success: false,
                message: "One or more students could not be found"
            });
        }

        const operations = records.map(record => {
            const filter = {
                student: new mongoose.Types.ObjectId(record.studentId),
                date
            };

            if (record.status === "Not marked") {
                return { deleteOne: { filter } };
            }

            return {
                updateOne: {
                    filter,
                    update: {
                        $set: {
                            status: record.status,
                            markedBy: req.auth.email
                        }
                    },
                    upsert: true
                }
            };
        });

        if (operations.length) {
            await Attendance.bulkWrite(operations, { ordered: true });
        }

        return res.status(200).json({
            success: true,
            message: "Attendance saved successfully",
            count: records.length
        });
    } catch (error) {
        console.error("Failed to save daily attendance:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to save attendance"
        });
    }
};

module.exports = { getDailyAttendance, saveDailyAttendance };
