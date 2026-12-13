
const mongoose = require("mongoose");

const AlertHistory = require("../models/AlertHistory");
const RecurringIncident = require("../models/RecurringIncident");

const {
    detectRecurringIncidents
} = require("../services/recurringIncidentService");


// ==========================================
// POST: Run recurring incident detection
// ==========================================

const runRecurringDetection = async (req, res) => {
    try {
        const result = await detectRecurringIncidents();

        return res.status(200).json({
            success: true,
            message: "Recurring incident detection completed",
            data: result
        });

    } catch (error) {
        console.error("Detection error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to detect recurring incidents"
        });
    }
};


// ==========================================
// GET: Retrieve recurring incidents
// ==========================================

const getRecurringIncidents = async (req, res) => {
    try {
        const page = Number(req.query.page || 1);
        const limit = Number(req.query.limit || 20);

        if (
            !Number.isInteger(page) ||
            page < 1 ||
            !Number.isInteger(limit) ||
            limit < 1 ||
            limit > 100
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid pagination parameters"
            });
        }

        const { status, severity } = req.query;

        const filter = {};

        if (status) {
            if (!["active", "resolved"].includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid status filter"
                });
            }

            filter.status = status;
        }

        if (severity) {
            if (
                !["low", "medium", "high", "critical"].includes(severity)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid severity filter"
                });
            }

            filter.severity = severity;
        }

        const skip = (page - 1) * limit;

        const [incidents, total] = await Promise.all([
            RecurringIncident.find(filter)
                .sort({ lastSeen: -1 })
                .skip(skip)
                .limit(limit),

            RecurringIncident.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            data: {
                incidents,
                pagination: {
                    total,
                    page,
                    limit,
                    totalPages: Math.ceil(total / limit)
                }
            }
        });

    } catch (error) {
        console.error("Get recurring incidents error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve recurring incidents"
        });
    }
};


// ==========================================
// PATCH: Resolve recurring incident
// ==========================================

const resolveRecurringIncident = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid incident ID"
            });
        }

        const incident = await RecurringIncident.findByIdAndUpdate(
            id,
            {
                $set: {
                    status: "resolved"
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!incident) {
            return res.status(404).json({
                success: false,
                message: "Recurring incident not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Recurring incident resolved successfully",
            data: incident
        });

    } catch (error) {
        console.error("Resolve incident error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to resolve recurring incident"
        });
    }
};


// ==========================================
// GET: Recurring incident analytics
// ==========================================

const getRecurringIncidentAnalytics = async (req, res) => {
    try {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

        // Fetch and group alert history
        const patterns = await AlertHistory.aggregate([
            {
                $match: {
                    action: "CREATED",
                    createdAt: {
                        $gte: sevenDaysAgo
                    }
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
                        type: "$type",
                        day: {
                            $dateToString: {
                                format: "%Y-%m-%d",
                                date: "$createdAt"
                            }
                        }
                    },

                    dailyCount: {
                        $sum: 1
                    },

                    severity: {
                        $last: "$severity"
                    },

                    firstSeen: {
                        $min: "$createdAt"
                    },

                    lastSeen: {
                        $max: "$createdAt"
                    }
                }
            },

            {
                $group: {
                    _id: {
                        service: "$_id.service",
                        environment: "$_id.environment",
                        type: "$_id.type"
                    },

                    occurrenceCount: {
                        $sum: "$dailyCount"
                    },

                    firstSeen: {
                        $min: "$firstSeen"
                    },

                    lastSeen: {
                        $max: "$lastSeen"
                    },

                    severity: {
                        $last: "$severity"
                    },

                    dailyActivity: {
                        $push: {
                            date: "$_id.day",
                            count: "$dailyCount"
                        }
                    }
                }
            },

            {
                $match: {
                    occurrenceCount: {
                        $gte: 3
                    }
                }
            },

            {
                $sort: {
                    occurrenceCount: -1
                }
            }
        ]);

        // Most frequent recurring incidents
        const mostFrequentIncidents = patterns
            .slice(0, 10)
            .map(pattern => ({
                service: pattern._id.service,
                environment: pattern._id.environment,
                type: pattern._id.type,
                severity: pattern.severity,
                occurrenceCount: pattern.occurrenceCount
            }));

        // Severity distribution
        const severityDistribution = {
            low: 0,
            medium: 0,
            high: 0,
            critical: 0
        };

        patterns.forEach(pattern => {
            const severity = String(
                pattern.severity || "medium"
            ).toLowerCase();

            if (severityDistribution[severity] !== undefined) {
                severityDistribution[severity]++;
            }
        });

        // Top affected services
        const serviceMap = {};

        patterns.forEach(pattern => {
            const service = pattern._id.service || "Unknown";

            serviceMap[service] =
                (serviceMap[service] || 0) +
                pattern.occurrenceCount;
        });

        const topAffectedServices = Object.entries(serviceMap)
            .map(([service, occurrences]) => ({
                service,
                occurrences
            }))
            .sort((a, b) => b.occurrences - a.occurrences)
            .slice(0, 10);

        // Daily incident trends
        const trendMap = {};

        patterns.forEach(pattern => {
            pattern.dailyActivity.forEach(day => {
                trendMap[day.date] =
                    (trendMap[day.date] || 0) + day.count;
            });
        });

        const incidentTrends = Object.entries(trendMap)
            .map(([date, count]) => ({
                date,
                count
            }))
            .sort((a, b) => a.date.localeCompare(b.date));

        return res.status(200).json({
            success: true,

            data: {
                totalRecurringIncidents: patterns.length,
                mostFrequentIncidents,
                severityDistribution,
                topAffectedServices,
                incidentTrends
            }
        });

    } catch (error) {
        console.error(
            "Recurring incident analytics error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve recurring incident analytics"
        });
    }
};


// ==========================================
// EXPORT ALL CONTROLLERS
// ==========================================

module.exports = {
    runRecurringDetection,
    getRecurringIncidents,
    resolveRecurringIncident,
    getRecurringIncidentAnalytics
};
