
const AlertHistory = require("../models/AlertHistory");
const Event = require("../models/event");
const Alert = require("../models/Alert");

// Alert detection thresholds
const ERROR_THRESHOLD = 5;
const ERROR_WINDOW = 60 * 1000;

const SLOW_API_THRESHOLD = 2000;

const HEALTH_WINDOW = 5 * 60 * 1000;
const DEGRADED_ERROR_RATE = 5;
const CRITICAL_ERROR_RATE = 10;
const DEGRADED_P95 = 1000;
const CRITICAL_P95 = 2000;


// Record alert lifecycle history
const recordAlertHistory = async (alert, action) => {

    try {

        await AlertHistory.create({
            alertId: alert._id,
            action: action.toUpperCase(),
            type: alert.type,
            service: alert.service,
            environment: alert.environment,
            severity: alert.severity,
            message: alert.message,
            threshold: alert.threshold,
            actualValue: alert.actualValue,
            resolved: alert.resolved
        });

    } catch (error) {

        console.error(
            "Alert History Recording Error:",
            error.message
        );
    }
};


// Update an existing alert
const updateExistingAlert = async (alert, data) => {

    alert.message = data.message;
    alert.severity = data.severity;
    alert.threshold = data.threshold;
    alert.actualValue = data.actualValue;

    await alert.save();

    await recordAlertHistory(alert, "updated");

    return {
        alert,
        action: "updated"
    };
};


// Create or update an alert
const createOrUpdateAlert = async (data) => {

    const {
        type,
        service,
        environment
    } = data;

    const existingAlert = await Alert.findOne({
        type,
        service,
        environment,
        resolved: false
    });

    if (existingAlert) {
        return updateExistingAlert(existingAlert, data);
    }

    try {

        const newAlert = await Alert.create(data);

        await recordAlertHistory(newAlert, "created");

        return {
            alert: newAlert,
            action: "created"
        };

    } catch (error) {

        // Handle a duplicate creation race if a unique index exists
        if (error.code === 11000) {

            const alert = await Alert.findOne({
                type,
                service,
                environment,
                resolved: false
            });

            if (alert) {
                return updateExistingAlert(alert, data);
            }
        }

        throw error;
    }
};


// Detect error spikes
const detectErrorSpike = async (event) => {

    if (
        event.eventType !== "api_request" ||
        event.statusCode < 400
    ) {
        return null;
    }

    const oneMinuteAgo = new Date(Date.now() - ERROR_WINDOW);

    const errorCount = await Event.countDocuments({
        service: event.service,
        environment: event.environment,
        eventType: "api_request",
        statusCode: { $gte: 400 },
        timestamp: { $gte: oneMinuteAgo }
    });

    if (errorCount >= ERROR_THRESHOLD) {

        return createOrUpdateAlert({
            type: "ERROR_SPIKE",
            service: event.service,
            environment: event.environment,
            message: `${errorCount} failed requests detected within one minute`,
            severity: errorCount >= 10 ? "critical" : "high",
            threshold: ERROR_THRESHOLD,
            actualValue: errorCount
        });
    }

    return null;
};


// Detect slow API responses
const detectSlowAPI = async (event) => {

    if (
        event.eventType !== "api_request" ||
        event.responseTimeMs <= SLOW_API_THRESHOLD
    ) {
        return null;
    }

    return createOrUpdateAlert({
        type: "SLOW_API",
        service: event.service,
        environment: event.environment,
        message: `Slow API detected: ${event.endpoint} took ${event.responseTimeMs} ms`,
        severity: event.responseTimeMs >= 5000
            ? "critical"
            : "high",
        threshold: SLOW_API_THRESHOLD,
        actualValue: event.responseTimeMs
    });
};


// Detect unusual activity
const detectUnusualActivity = async (event) => {

    if (event.eventType !== "api_request") {
        return null;
    }

    const oneMinuteAgo = new Date(Date.now() - ERROR_WINDOW);

    const activityCount = await Event.countDocuments({
        service: event.service,
        environment: event.environment,
        eventType: "api_request",
        timestamp: { $gte: oneMinuteAgo }
    });

    const ACTIVITY_THRESHOLD = 50;

    if (activityCount > ACTIVITY_THRESHOLD) {

        return createOrUpdateAlert({
            type: "UNUSUAL_ACTIVITY",
            service: event.service,
            environment: event.environment,
            message: `${activityCount} API requests detected within one minute`,
            severity: activityCount >= 100 ? "critical" : "high",
            threshold: ACTIVITY_THRESHOLD,
            actualValue: activityCount
        });
    }

    return null;
};


// Detect service health changes
const detectServiceHealth = async (event) => {

    if (event.eventType !== "api_request") {
        return null;
    }

    const windowStart = new Date(Date.now() - HEALTH_WINDOW);

    const [metrics] = await Event.aggregate([

        {
            $match: {
                service: event.service,
                environment: event.environment,
                eventType: "api_request",
                timestamp: { $gte: windowStart }
            }
        },

        {
            $group: {
                _id: null,

                totalRequests: {
                    $sum: 1
                },

                failedRequests: {
                    $sum: {
                        $cond: [
                            { $gte: ["$statusCode", 400] },
                            1,
                            0
                        ]
                    }
                },

                percentiles: {
                    $percentile: {
                        input: "$responseTimeMs",
                        p: [0.95],
                        method: "approximate"
                    }
                }
            }
        }

    ]);

    if (!metrics || metrics.totalRequests === 0) {
        return null;
    }

    const errorRate =
        (metrics.failedRequests / metrics.totalRequests) * 100;

    const p95 = metrics.percentiles?.[0] || 0;

    let status = "Healthy";
    let severity = null;

    if (
        errorRate >= CRITICAL_ERROR_RATE ||
        p95 >= CRITICAL_P95
    ) {
        status = "Critical";
        severity = "critical";
    } else if (
        errorRate >= DEGRADED_ERROR_RATE ||
        p95 >= DEGRADED_P95
    ) {
        status = "Degraded";
        severity = "medium";
    }

    const existingAlert = await Alert.findOne({
        type: "SERVICE_HEALTH",
        service: event.service,
        environment: event.environment,
        resolved: false
    });

    // Resolve an existing health alert after recovery
    if (status === "Healthy") {

        if (existingAlert) {

            existingAlert.resolved = true;
            existingAlert.resolvedAt = new Date();

            await existingAlert.save();

            await recordAlertHistory(
                existingAlert,
                "resolved"
            );

            return {
                alert: existingAlert,
                action: "resolved"
            };
        }

        return null;
    }

    const message =
        `${event.service} is ${status}. ` +
        `Error rate: ${errorRate.toFixed(2)}%, ` +
        `P95 latency: ${p95.toFixed(2)} ms.`;

    return createOrUpdateAlert({

        type: "SERVICE_HEALTH",
        service: event.service,
        environment: event.environment,
        message,
        severity,

        threshold: status === "Critical"
            ? CRITICAL_ERROR_RATE
            : DEGRADED_ERROR_RATE,

        actualValue: Number(errorRate.toFixed(2))

    });
};


// Main alert detection function
const processEvent = async (event) => {

    const alerts = [];

    try {

        const detectors = [
            detectErrorSpike,
            detectSlowAPI,
            detectUnusualActivity,
            detectServiceHealth
        ];

        for (const detector of detectors) {

            const result = await detector(event);

            if (result) {
                alerts.push(result);
            }
        }

        return alerts;

    } catch (error) {

        console.error("Alert Detection Error:", error);

        return [];
    }
};


module.exports = {
    processEvent
};
