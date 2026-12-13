
const express = require("express");

const {
    getAnalyticsSummary,
    getAnalyticsTimeline,
    getServiceAnalytics,
    getErrorAnalytics,
    getAlertTrends
} = require("../controllers/analyticsController");

const router = express.Router();

// Summary analytics
router.get("/summary", getAnalyticsSummary);

// Historical timeline
router.get("/timeline", getAnalyticsTimeline);

// Service analytics
router.get("/services", getServiceAnalytics);

// Error analytics
router.get("/errors", getErrorAnalytics);

// Alert trends
router.get("/alert-trends", getAlertTrends);

module.exports = router;
