const express = require("express");
const { getOutbox, queueMessage, deleteMessage } = require("../controllers/smsController");

const router = express.Router();

router.get("/", getOutbox);
router.post("/", queueMessage);
router.delete("/:id", deleteMessage);

module.exports = router;
