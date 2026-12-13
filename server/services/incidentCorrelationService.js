
const crypto = require("crypto");

const AlertHistory = require("../models/AlertHistory");
const IncidentCorrelation = require("../models/IncidentCorrelation");

const detectIncidentCorrelations = async () => {
    try {
        const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);

        const alerts = await AlertHistory.find({
            createdAt: { $gte: fiveMinutesAgo },
            action: "CREATED"
        }).sort({ createdAt: 1 });

        const groups = {};

        for (const alert of alerts) {
            const environment = alert.environment || "development";

            if (!groups[environment]) {
                groups[environment] = [];
            }

            groups[environment].push(alert);
        }

        const correlations = [];

        for (const [environment, groupAlerts] of Object.entries(groups)) {

            if (groupAlerts.length < 2) {
                continue;
            }

            const services = [
                ...new Set(groupAlerts.map(alert => alert.service))
            ].sort();

            if (services.length < 2) {
                continue;
            }

            const alertIds = [
                ...new Set(
                    groupAlerts
                        .map(alert => alert.alertId)
                        .filter(Boolean)
                        .map(id => id.toString())
                )
            ];

            if (alertIds.length < 2) {
                continue;
            }

            const correlationKey = [
                environment,
                ...services
            ].join("_");

            const correlationId = crypto
                .createHash("sha256")
                .update(correlationKey)
                .digest("hex");

            const severityOrder = {
                low: 1,
                medium: 2,
                high: 3,
                critical: 4
            };

            const severity = groupAlerts.reduce((highest, alert) => {
                return (
                    (severityOrder[alert.severity] || 1) >
                    (severityOrder[highest] || 1)
                )
                    ? alert.severity
                    : highest;
            }, "low");

            // Check whether this correlation already exists
            const existingCorrelation =
                await IncidentCorrelation.findOne({ correlationId });

            let correlation;

            if (existingCorrelation) {

                const existingAlertIds = new Set(
                    existingCorrelation.alerts.map(id => id.toString())
                );

                // Identify only genuinely new alerts
                const newAlertIds = alertIds.filter(
                    id => !existingAlertIds.has(id)
                );

                if (newAlertIds.length > 0) {

                    correlation = await IncidentCorrelation.findOneAndUpdate(
                        { correlationId },
                        {
                            $set: {
                                title: `Correlated incidents across ${services.length} services`,
                                description: `${groupAlerts.length} alerts detected across ${services.join(", ")}.`,
                                services,
                                environment,
                                severity,
                                correlationReason: "Multiple alerts detected across different services within a 5-minute window.",
                                lastSeen: groupAlerts[groupAlerts.length - 1].createdAt,
                                status: "active"
                            },
                            $addToSet: {
                                alerts: { $each: newAlertIds }
                            },
                            $inc: {
                                occurrenceCount: 1
                            }
                        },
                        { new: true }
                    );

                } else {
                    // Same alerts: do not increase occurrenceCount
                    correlation = existingCorrelation;
                }

            } else {

                // First occurrence of this correlation
                correlation = await IncidentCorrelation.create({
                    correlationId,
                    title: `Correlated incidents across ${services.length} services`,
                    description: `${groupAlerts.length} alerts detected across ${services.join(", ")}.`,
                    alerts: alertIds,
                    services,
                    environment,
                    severity,
                    correlationReason: "Multiple alerts detected across different services within a 5-minute window.",
                    occurrenceCount: 1,
                    firstSeen: groupAlerts[0].createdAt,
                    lastSeen: groupAlerts[groupAlerts.length - 1].createdAt,
                    status: "active"
                });
            }

            correlations.push(correlation);
        }

        return {
            success: true,
            count: correlations.length,
            correlations
        };

    } catch (error) {
        console.error("Incident correlation error:", error);
        throw error;
    }
};

module.exports = {
    detectIncidentCorrelations
};
