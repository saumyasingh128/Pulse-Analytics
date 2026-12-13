
const express = require("express");

const router = express.Router();

const {
    runRecurringDetection,
    getRecurringIncidents,
    resolveRecurringIncident,
    getRecurringIncidentAnalytics
} = require("../controllers/recurringIncidentController");

// Run recurring incident detection
router.post("/detect", runRecurringDetection);

// Get all recurring incidents with filters and pagination
router.get("/", getRecurringIncidents);

// Get recurring incident analytics
router.get("/analytics", getRecurringIncidentAnalytics);

// Resolve a recurring incident
router.patch("/:id/resolve", resolveRecurringIncident);

module.exports = router;
