
const express = require("express");
const router = express.Router();

const {
    runIncidentCorrelation,
    getIncidentCorrelations,
    resolveIncidentCorrelation,
    reopenIncidentCorrelation,
    getIncidentCorrelationAnalytics
} = require("../controllers/incidentCorrelationController");

// Run correlation detection
router.post("/detect", runIncidentCorrelation);

// Get incident correlation analytics
router.get("/analytics", getIncidentCorrelationAnalytics);

// Get all correlations
router.get("/", getIncidentCorrelations);

// Resolve a correlation
router.patch("/:id/resolve", resolveIncidentCorrelation);

// Reopen a correlation
router.patch("/:id/reopen", reopenIncidentCorrelation);

module.exports = router;
