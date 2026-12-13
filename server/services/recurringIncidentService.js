
const crypto = require("crypto");

const AlertHistory = require("../models/AlertHistory");
const RecurringIncident = require("../models/RecurringIncident");

const detectRecurringIncidents = async () => {
    try {
        // Analyze alerts from the last 7 days
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

        // Only consider newly created alerts
        const recurringPatterns = await AlertHistory.aggregate([
            {
                $match: {
                    action: "CREATED",
                    createdAt: { $gte: sevenDaysAgo }
                }
            },

            {
                $sort: {
                    createdAt: 1
                }
            },

            {
                $group: {
                    _id: {
                        service: "$service",
                        environment: "$environment",
                        type: "$type"
                    },

                    occurrenceCount: {
                        $sum: 1
                    },

                    firstSeen: {
                        $min: "$createdAt"
                    },

                    lastSeen: {
                        $max: "$createdAt"
                    },

                    severity: {
                        $last: "$severity"
                    },

                    message: {
                        $last: "$message"
                    }
                }
            },

            {
                $match: {
                    occurrenceCount: { $gte: 3 }
                }
            }
        ]);

        const detectedIncidents = [];

        for (const pattern of recurringPatterns) {

            const { service, environment, type } = pattern._id;

            // Generate a stable fingerprint
            const fingerprint = crypto
                .createHash("sha256")
                .update(
                    `${service || "unknown"}_${environment || "unknown"}_${type || "unknown"}`
                )
                .digest("hex");

            const title = `Recurring ${type || "Alert"} in ${service || "Unknown Service"}`;

            const description =
                `${pattern.occurrenceCount} similar alerts detected ` +
                `in ${service || "unknown service"} ` +
                `(${environment || "unknown environment"}) ` +
                `during the last 7 days.`;

            // Create or update the recurring incident
            
const incident = await RecurringIncident.findOneAndUpdate(
    { fingerprint },

    {
        $set: {
            title,
            description,
            severity: pattern.severity || "medium",
            occurrenceCount: pattern.occurrenceCount,
            lastSeen: pattern.lastSeen
        },

        $setOnInsert: {
            fingerprint,
            firstSeen: pattern.firstSeen,
            status: "active"
        }
    },

    {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true
    }
);


            detectedIncidents.push(incident);
        }

        return {
            success: true,
            count: detectedIncidents.length,
            incidents: detectedIncidents
        };

    } catch (error) {

        console.error(
            "Recurring incident detection error:",
            error
        );

        throw error;
    }
};

module.exports = {
    detectRecurringIncidents
};
