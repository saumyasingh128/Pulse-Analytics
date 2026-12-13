
const Event = require("../models/event");
const Alert = require("../models/Alert");
const AlertHistory = require("../models/AlertHistory");

const ERROR_THRESHOLD = 5;
const SLOW_API_THRESHOLD = 2000;
const ACTIVITY_THRESHOLD = 50;


// Create alert and save its history
const createAlertWithHistory = async (alertData) => {

    try {

        const alert = await Alert.create(alertData);

        await AlertHistory.create({
            alertId: alert._id,
            action: "CREATED",
            type: alert.type,
            service: alert.service,
            environment: alert.environment,
            severity: alert.severity,
            message: alert.message,
            threshold: alert.threshold,
            actualValue: alert.actualValue,
            resolved: false
        });

        return alert;

    } catch (error) {

        // Ignore duplicate unresolved alert
        if (error.code === 11000) {
            return null;
        }

        throw error;
    }
};


const detectAlerts = async (event) => {

    try {

        const now = new Date();

        const oneMinuteAgo = new Date(
            now.getTime() - 60 * 1000
        );

        const environment =
            event.environment || "development";


        // 1. Slow API Detection

        if (event.responseTimeMs > SLOW_API_THRESHOLD) {

            await createAlertWithHistory({

                type: "SLOW_API",

                service: event.service,

                environment,

                message: `Slow API detected in ${event.service}`,

                severity: "high",

                threshold: SLOW_API_THRESHOLD,

                actualValue: event.responseTimeMs

            });
        }


        // 2. Error Spike Detection

        if (event.severity === "error") {

            const errorCount = await Event.countDocuments({

                service: event.service,

                severity: "error",

                createdAt: {
                    $gte: oneMinuteAgo
                }

            });


            if (errorCount > ERROR_THRESHOLD) {

                const existingAlert = await Alert.findOne({

                    type: "ERROR_SPIKE",

                    service: event.service,

                    environment,

                    resolved: false

                });


                if (!existingAlert) {

                    await createAlertWithHistory({

                        type: "ERROR_SPIKE",

                        service: event.service,

                        environment,

                        message: `Error spike detected in ${event.service}`,

                        severity: "critical",

                        threshold: ERROR_THRESHOLD,

                        actualValue: errorCount

                    });
                }
            }
        }


        // 3. Unusual Activity Detection

        const activityCount = await Event.countDocuments({

            service: event.service,

            createdAt: {
                $gte: oneMinuteAgo
            }

        });


        if (activityCount > ACTIVITY_THRESHOLD) {

            const existingAlert = await Alert.findOne({

                type: "UNUSUAL_ACTIVITY",

                service: event.service,

                environment,

                resolved: false

            });


            if (!existingAlert) {

                await createAlertWithHistory({

                    type: "UNUSUAL_ACTIVITY",

                    service: event.service,

                    environment,

                    message: `Unusual activity detected in ${event.service}`,

                    severity: "high",

                    threshold: ACTIVITY_THRESHOLD,

                    actualValue: activityCount

                });
            }
        }

    } catch (error) {

        console.error(
            "Alert Detection Error:",
            error.message
        );

    }
};


module.exports = detectAlerts;
