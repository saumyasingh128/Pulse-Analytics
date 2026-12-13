
const express = require("express");

const router = express.Router();

const {
    getAlertHistory
} = require("../controllers/alertHistoryController");

router.get("/", getAlertHistory);

module.exports = router;
