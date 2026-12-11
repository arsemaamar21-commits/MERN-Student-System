const express = require("express");
const {
    getDailyAttendance,
    saveDailyAttendance
} = require("../controllers/attendanceController");

const router = express.Router();

router.get("/", getDailyAttendance);
router.put("/", saveDailyAttendance);

module.exports = router;
