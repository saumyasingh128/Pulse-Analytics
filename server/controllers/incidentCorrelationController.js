
const mongoose = require("mongoose");
const IncidentCorrelation = require("../models/IncidentCorrelation");

const {
    detectIncidentCorrelations
} = require("../services/incidentCorrelationService");

// POST: Run incident correlation detection
const runIncidentCorrelation = async (req, res) => {
    try {
        const result = await detectIncidentCorrelations();

        return res.status(200).json({
            success: true,
            message: "Incident correlation completed successfully",
            data: result
        });

    } catch (error) {
        console.error("Run incident correlation error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to run incident correlation",
            error: error.message
        });
    }
};

// GET: Retrieve all incident correlations


const getIncidentCorrelations = async (req, res) => {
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

        const filter = {};

        // Status filter
        const status = req.query.status;

        if (status && status !== "all") {
            if (!["active", "resolved"].includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid status filter"
                });
            }

            filter.status = status;
        }

        // Environment filter
        const environment = req.query.environment;

        if (environment && environment !== "all") {
            if (!["development", "staging", "production"].includes(environment)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid environment filter"
                });
            }

            filter.environment = environment;
        }

        // Severity filter
        const severity = req.query.severity;

        if (severity && severity !== "all") {
            if (!["critical", "high", "medium", "low"].includes(severity)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid severity filter"
                });
            }

            filter.severity = severity;
        }

        // Search by correlation ID or affected service
        const search = req.query.search?.trim();

        if (search) {
            const escapedSearch = search.replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            const searchConditions = [
                {
                    correlationId: {
                        $regex: escapedSearch,
                        $options: "i"
                    }
                },
                {
                    services: {
                        $regex: escapedSearch,
                        $options: "i"
                    }
                }
            ];

            // Also allow exact MongoDB document ID searches
            if (mongoose.Types.ObjectId.isValid(search)) {
                searchConditions.push({
                    _id: new mongoose.Types.ObjectId(search)
                });
            }

            filter.$or = searchConditions;
        }

        // Date range filter (based on lastSeen)
        const { fromDate, toDate } = req.query;

        if (fromDate || toDate) {
            const dateFilter = {};

            if (fromDate) {
                const startDate = new Date(`${fromDate}T00:00:00.000Z`);

                if (
                    Number.isNaN(startDate.getTime()) ||
                    startDate.toISOString().slice(0, 10) !== fromDate
                ) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid fromDate. Use YYYY-MM-DD."
                    });
                }

                dateFilter.$gte = startDate;
            }

            if (toDate) {
                const endDate = new Date(`${toDate}T00:00:00.000Z`);

                if (
                    Number.isNaN(endDate.getTime()) ||
                    endDate.toISOString().slice(0, 10) !== toDate
                ) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid toDate. Use YYYY-MM-DD."
                    });
                }

                endDate.setUTCDate(endDate.getUTCDate() + 1);
                dateFilter.$lt = endDate;
            }

            if (
                fromDate &&
                toDate &&
                fromDate > toDate
            ) {
                return res.status(400).json({
                    success: false,
                    message: "fromDate cannot be later than toDate"
                });
            }

            filter.lastSeen = dateFilter;
        }

        // Retrieve filtered correlations
        const correlations = await IncidentCorrelation.find(filter)
            .populate("alerts")
            .sort({ lastSeen: -1 })
            .skip((page - 1) * limit)
            .limit(limit);

        // Count matching correlations
        const total = await IncidentCorrelation.countDocuments(filter);

        return res.status(200).json({
            success: true,
            message: "Incident correlations retrieved successfully",
            data: {
                correlations,
                pagination: {
                    total,
                    page,
                    limit,
                    totalPages: Math.ceil(total / limit)
                }
            }
        });

    } catch (error) {
        console.error("Get incident correlations error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve incident correlations",
            error: error.message
        });
    }
};


// PATCH: Resolve an active incident correlation
const resolveIncidentCorrelation = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid incident correlation ID"
            });
        }

        const correlation = await IncidentCorrelation.findById(id);

        if (!correlation) {
            return res.status(404).json({
                success: false,
                message: "Incident correlation not found"
            });
        }

        if (correlation.status === "resolved") {
            return res.status(409).json({
                success: false,
                message: "Incident correlation is already resolved"
            });
        }

        correlation.status = "resolved";

        await correlation.save();

        return res.status(200).json({
            success: true,
            message: "Incident correlation resolved successfully",
            data: correlation
        });

    } catch (error) {
        console.error("Resolve incident correlation error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to resolve incident correlation",
            error: error.message
        });
    }
};

// PATCH: Reopen a resolved incident correlation
const reopenIncidentCorrelation = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid incident correlation ID"
            });
        }

        const correlation = await IncidentCorrelation.findById(id);

        if (!correlation) {
            return res.status(404).json({
                success: false,
                message: "Incident correlation not found"
            });
        }

        if (correlation.status === "active") {
            return res.status(409).json({
                success: false,
                message: "Incident correlation is already active"
            });
        }

        correlation.status = "active";

        await correlation.save();

        return res.status(200).json({
            success: true,
            message: "Incident correlation reopened successfully",
            data: correlation
        });

    } catch (error) {
        console.error("Reopen incident correlation error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to reopen incident correlation",
            error: error.message
        });
    }
};

// GET: Incident correlation analytics

// GET: Incident correlation analytics with filters
const getIncidentCorrelationAnalytics = async (req, res) => {
    try {
        const { environment, severity, days = "7" } = req.query;

        // Validate environment
        const validEnvironments = [
            "development",
            "staging",
            "production",
            "all"
        ];

        if (environment && !validEnvironments.includes(environment)) {
            return res.status(400).json({
                success: false,
                message: "Invalid environment filter"
            });
        }

        // Validate severity
        const validSeverities = [
            "critical",
            "high",
            "medium",
            "low",
            "all"
        ];

        if (severity && !validSeverities.includes(severity)) {
            return res.status(400).json({
                success: false,
                message: "Invalid severity filter"
            });
        }

        // Validate date range
        if (!["7", "30", "all"].includes(days)) {
            return res.status(400).json({
                success: false,
                message: "Invalid date range. Use 7, 30, or all."
            });
        }

        // Build common filters
        const filter = {};

        if (environment && environment !== "all") {
            filter.environment = environment;
        }

        if (severity && severity !== "all") {
            filter.severity = severity;
        }

        // Calculate date range
        const endDate = new Date();
        let startDate = null;

        if (days !== "all") {
            startDate = new Date();
            startDate.setUTCHours(0, 0, 0, 0);
            startDate.setUTCDate(
                startDate.getUTCDate() - (Number(days) - 1)
            );
        }

        // Date filter for trend chart
        const trendFilter = { ...filter };

        if (startDate) {
            trendFilter.createdAt = {
                $gte: startDate,
                $lte: endDate
            };
        }

        const [
            totalCorrelations,
            activeCorrelations,
            resolvedCorrelations,
            severityDistribution,
            environmentDistribution,
            topServices,
            dailyTrends
        ] = await Promise.all([

            IncidentCorrelation.countDocuments(filter),

            IncidentCorrelation.countDocuments({
                ...filter,
                status: "active"
            }),

            IncidentCorrelation.countDocuments({
                ...filter,
                status: "resolved"
            }),

            IncidentCorrelation.aggregate([
                { $match: filter },
                {
                    $group: {
                        _id: "$severity",
                        count: { $sum: 1 }
                    }
                },
                {
                    $project: {
                        _id: 0,
                        severity: "$_id",
                        count: 1
                    }
                }
            ]),

            IncidentCorrelation.aggregate([
                { $match: filter },
                {
                    $group: {
                        _id: "$environment",
                        count: { $sum: 1 }
                    }
                },
                {
                    $project: {
                        _id: 0,
                        environment: "$_id",
                        count: 1
                    }
                }
            ]),

            IncidentCorrelation.aggregate([
                { $match: filter },
                { $unwind: "$services" },
                {
                    $group: {
                        _id: "$services",
                        count: { $sum: 1 }
                    }
                },
                { $sort: { count: -1 } },
                { $limit: 5 },
                {
                    $project: {
                        _id: 0,
                        service: "$_id",
                        count: 1
                    }
                }
            ]),

            IncidentCorrelation.aggregate([
                { $match: trendFilter },
                {
                    $group: {
                        _id: {
                            $dateToString: {
                                format: "%Y-%m-%d",
                                date: "$createdAt",
                                timezone: "UTC"
                            }
                        },
                        count: { $sum: 1 }
                    }
                },
                { $sort: { _id: 1 } },
                {
                    $project: {
                        _id: 0,
                        date: "$_id",
                        count: 1
                    }
                }
            ])
        ]);

        // Prepare trend dates
        const correlationTrends = [];
        const trendMap = new Map(
            dailyTrends.map(item => [item.date, item.count])
        );

        if (days === "all") {
            dailyTrends.forEach(item => {
                correlationTrends.push(item);
            });
        } else {
            for (let i = 0; i < Number(days); i++) {
                const date = new Date(startDate);
                date.setUTCDate(date.getUTCDate() + i);

                const formattedDate = date.toISOString().split("T")[0];

                correlationTrends.push({
                    date: formattedDate,
                    count: trendMap.get(formattedDate) || 0
                });
            }
        }

        return res.status(200).json({
            success: true,
            message: "Incident correlation analytics retrieved successfully",
            filters: {
                environment: environment || "all",
                severity: severity || "all",
                days
            },
            data: {
                summary: {
                    totalCorrelations,
                    activeCorrelations,
                    resolvedCorrelations
                },
                severityDistribution,
                environmentDistribution,
                topServices,
                correlationTrends
            }
        });

    } catch (error) {
        console.error("Incident correlation analytics error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve incident correlation analytics",
            error: error.message
        });
    }
};



module.exports = {
    runIncidentCorrelation,
    getIncidentCorrelations,
    resolveIncidentCorrelation,
    reopenIncidentCorrelation,
    getIncidentCorrelationAnalytics
};
