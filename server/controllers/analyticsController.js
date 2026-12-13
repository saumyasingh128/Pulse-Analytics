
const Event = require("../models/event");
const AlertHistory = require("../models/AlertHistory");

// Build common filters for analytics queries
const buildAnalyticsFilter = (query) => {

    const match = {
        eventType: "api_request"
    };

    // Filter by service
    if (query.service) {
        match.service = query.service.trim();
    }

    // Filter by environment
    if (query.environment) {

        const allowedEnvironments = [
            "development",
            "staging",
            "production"
        ];

        if (!allowedEnvironments.includes(query.environment)) {
            return {
                error: "Invalid environment filter"
            };
        }

        match.environment = query.environment;
    }

    // Filter by date range
    const dateFilter = {};

    if (query.from) {
        const fromDate = new Date(query.from);

        if (Number.isNaN(fromDate.getTime())) {
            return {
                error: "Invalid from date"
            };
        }

        dateFilter.$gte = fromDate;
    }

    if (query.to) {
        const toDate = new Date(query.to);

        if (Number.isNaN(toDate.getTime())) {
            return {
                error: "Invalid to date"
            };
        }

        dateFilter.$lte = toDate;
    }

    if (
        dateFilter.$gte &&
        dateFilter.$lte &&
        dateFilter.$gte > dateFilter.$lte
    ) {
        return {
            error: "From date cannot be later than to date"
        };
    }

    if (Object.keys(dateFilter).length > 0) {
        match.timestamp = dateFilter;
    }

    return { match };
};


// GET: Overall Analytics Summary
const getAnalyticsSummary = async (req, res) => {

    try {

        const { match, error } =
            buildAnalyticsFilter(req.query);

        if (error) {
            return res.status(400).json({
                success: false,
                message: error
            });
        }

        // MongoDB Aggregation Pipeline
        const pipeline = [

            // Stage 1: Filter API events
            {
                $match: match
            },

            // Stage 2: Calculate analytics
            {
                $group: {

                    _id: null,

                    totalRequests: {
                        $sum: 1
                    },

                    successfulRequests: {
                        $sum: {
                            $cond: [
                                { $lt: ["$statusCode", 400] },
                                1,
                                0
                            ]
                        }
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

                    averageResponseTimeMs: {
                        $avg: "$responseTimeMs"
                    },

                    maxResponseTimeMs: {
                        $max: "$responseTimeMs"
                    },

                    // Calculate 95th and 99th percentile latency
                    p95AndP99ResponseTime: {
                        $percentile: {
                            input: "$responseTimeMs",
                            p: [0.95, 0.99],
                            method: "approximate"
                        }
                    }
                }
            }
        ];

        // Execute pipeline in MongoDB
        const results = await Event.aggregate(pipeline);

        // Handle empty collection
        const stats = results[0] || {
            totalRequests: 0,
            successfulRequests: 0,
            failedRequests: 0,
            averageResponseTimeMs: 0,
            maxResponseTimeMs: 0,
            p95AndP99ResponseTime: [0, 0]
        };

        const total = stats.totalRequests;

        const successRate = total
            ? (stats.successfulRequests / total) * 100
            : 0;

        const errorRate = total
            ? (stats.failedRequests / total) * 100
            : 0;

        return res.status(200).json({

            success: true,

            data: {

                totalRequests: stats.totalRequests,

                successfulRequests:
                    stats.successfulRequests,

                failedRequests:
                    stats.failedRequests,

                successRate:
                    Number(successRate.toFixed(2)),

                errorRate:
                    Number(errorRate.toFixed(2)),

                averageResponseTimeMs:
                    Number(
                        (stats.averageResponseTimeMs || 0).toFixed(2)
                    ),

                p95ResponseTimeMs:
                    stats.p95AndP99ResponseTime?.[0] ?? 0,

                p99ResponseTimeMs:
                    stats.p95AndP99ResponseTime?.[1] ?? 0,

                maxResponseTimeMs:
                    stats.maxResponseTimeMs || 0
            }
        });

    } catch (error) {

        console.error("Analytics Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to calculate analytics"
        });
    }
};


const getAnalyticsTimeline = async (req, res) => {

    try {

        // 1. Validate the requested time interval
        const allowedIntervals = ["minute", "hour", "day"];

        const interval = req.query.interval || "minute";

        if (!allowedIntervals.includes(interval)) {
            return res.status(400).json({
                success: false,
                message: "Interval must be minute, hour or day"
            });
        }

        // 2. Reuse our existing analytics filters
        const { match, error } =
            buildAnalyticsFilter(req.query);

        if (error) {
            return res.status(400).json({
                success: false,
                message: error
            });
        }

        // 3. Define the date range
        const now = new Date();

        let startDate;
        let endDate;

        if (!match.timestamp) {

            // Default: previous 24 hours
            endDate = now;

            startDate = new Date(
                now.getTime() - 24 * 60 * 60 * 1000
            );

        } else {

            const range = match.timestamp;

            // If only "to" is supplied, use 24 hours before it
            endDate = range.$lte || now;

            startDate = range.$gte || new Date(
                endDate.getTime() - 24 * 60 * 60 * 1000
            );
        }

        if (startDate > endDate) {
            return res.status(400).json({
                success: false,
                message: "From date cannot be later than to date"
            });
        }

        // Apply date boundaries to the MongoDB filter
        match.timestamp = {
            $gte: startDate,
            $lte: endDate
        };

        // 4. MongoDB Aggregation Pipeline
        const pipeline = [

            // Stage 1: Filter API events
            {
                $match: match
            },

            // Stage 2: Group events by time interval
            {
                $group: {

                    _id: {
                        $dateTrunc: {
                            date: "$timestamp",
                            unit: interval,
                            timezone: "UTC"
                        }
                    },

                    totalRequests: {
                        $sum: 1
                    },

                    successfulRequests: {
                        $sum: {
                            $cond: [
                                { $lt: ["$statusCode", 400] },
                                1,
                                0
                            ]
                        }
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

                    averageResponseTimeMs: {
                        $avg: "$responseTimeMs"
                    },

                    maxResponseTimeMs: {
                        $max: "$responseTimeMs"
                    }
                }
            },

            // Stage 3: Format the output
            {
                $project: {

                    _id: 0,

                    timestamp: "$_id",

                    totalRequests: 1,

                    successfulRequests: 1,

                    failedRequests: 1,

                    successRate: {
                        $round: [
                            {
                                $multiply: [
                                    {
                                        $divide: [
                                            "$successfulRequests",
                                            "$totalRequests"
                                        ]
                                    },
                                    100
                                ]
                            },
                            2
                        ]
                    },

                    errorRate: {
                        $round: [
                            {
                                $multiply: [
                                    {
                                        $divide: [
                                            "$failedRequests",
                                            "$totalRequests"
                                        ]
                                    },
                                    100
                                ]
                            },
                            2
                        ]
                    },

                    averageResponseTimeMs: {
                        $round: [
                            "$averageResponseTimeMs",
                            2
                        ]
                    },

                    maxResponseTimeMs: 1
                }
            },

            // Stage 4: Sort chronologically
            {
                $sort: {
                    timestamp: 1
                }
            }
        ];

        // 5. Execute aggregation
        const timeline = await Event.aggregate(pipeline);

        // 6. Return results
        return res.status(200).json({

            success: true,

            filters: {
                interval,
                timezone: "UTC",
                from: startDate,
                to: endDate
            },

            count: timeline.length,

            data: timeline
        });

    } catch (error) {

        console.error("Timeline Analytics Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to generate timeline analytics"
        });
    }
};


const getServiceAnalytics = async (req, res) => {

    try {

        // Reuse existing service, environment and date filters
        const { match, error } =
            buildAnalyticsFilter(req.query);

        if (error) {
            return res.status(400).json({
                success: false,
                message: error
            });
        }

        // MongoDB aggregation pipeline
        const pipeline = [

            // Stage 1: Filter API events
            {
                $match: match
            },

            // Stage 2: Group events by service
            {
                $group: {

                    _id: "$service",

                    totalRequests: {
                        $sum: 1
                    },

                    successfulRequests: {
                        $sum: {
                            $cond: [
                                { $lt: ["$statusCode", 400] },
                                1,
                                0
                            ]
                        }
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

                    averageResponseTimeMs: {
                        $avg: "$responseTimeMs"
                    },

                    maxResponseTimeMs: {
                        $max: "$responseTimeMs"
                    },

                    // Calculate 95th and 99th percentile latency
                    p95AndP99ResponseTime: {
                        $percentile: {
                            input: "$responseTimeMs",
                            p: [0.95, 0.99],
                            method: "approximate"
                        }
                    }
                }
            },

            // Stage 3: Calculate percentages and format output
            {
                $project: {

                    _id: 0,

                    service: "$_id",

                    totalRequests: 1,

                    successfulRequests: 1,

                    failedRequests: 1,

                    successRate: {
                        $round: [
                            {
                                $multiply: [
                                    {
                                        $divide: [
                                            "$successfulRequests",
                                            "$totalRequests"
                                        ]
                                    },
                                    100
                                ]
                            },
                            2
                        ]
                    },

                    errorRate: {
                        $round: [
                            {
                                $multiply: [
                                    {
                                        $divide: [
                                            "$failedRequests",
                                            "$totalRequests"
                                        ]
                                    },
                                    100
                                ]
                            },
                            2
                        ]
                    },

                    averageResponseTimeMs: {
                        $round: [
                            "$averageResponseTimeMs",
                            2
                        ]
                    },

                    p95ResponseTimeMs: {
                        $round: [
                            {
                                $arrayElemAt: [
                                    "$p95AndP99ResponseTime",
                                    0
                                ]
                            },
                            2
                        ]
                    },

                    p99ResponseTimeMs: {
                        $round: [
                            {
                                $arrayElemAt: [
                                    "$p95AndP99ResponseTime",
                                    1
                                ]
                            },
                            2
                        ]
                    },

                    maxResponseTimeMs: 1
                }
            },

            // Stage 4: Sort by request volume
            {
                $sort: {
                    totalRequests: -1
                }
            }
        ];

        // Execute aggregation
        const services = await Event.aggregate(pipeline);

        // Calculate overall statistics
        const overall = services.reduce(
            (result, service) => {

                result.totalRequests += service.totalRequests;
                result.successfulRequests += service.successfulRequests;
                result.failedRequests += service.failedRequests;

                return result;
            },
            {
                totalRequests: 0,
                successfulRequests: 0,
                failedRequests: 0
            }
        );

        const errorRate = overall.totalRequests
            ? (
                overall.failedRequests /
                overall.totalRequests
            ) * 100
            : 0;

        // Identify slowest service
        const slowestService = [...services].sort(
            (a, b) =>
                b.averageResponseTimeMs -
                a.averageResponseTimeMs
        )[0] || null;

        // Identify service with most failed requests
        const mostFailedService = [...services].sort(
            (a, b) =>
                b.failedRequests -
                a.failedRequests
        )[0] || null;

        return res.status(200).json({

            success: true,

            data: {

                overall: {
                    ...overall,
                    errorRate: Number(errorRate.toFixed(2))
                },

                serviceCount: services.length,

                slowestService: slowestService
                    ? {
                        service: slowestService.service,
                        averageResponseTimeMs:
                            slowestService.averageResponseTimeMs
                    }
                    : null,

                mostFailedService: mostFailedService
                    ? {
                        service: mostFailedService.service,
                        failedRequests:
                            mostFailedService.failedRequests
                    }
                    : null,

                services
            }
        });

    } catch (error) {

        console.error("Service Analytics Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to calculate service analytics"
        });
    }
};


const getErrorAnalytics = async (req, res) => {

    try {

        // 1. Reuse existing filters
        const { match, error } =
            buildAnalyticsFilter(req.query);

        if (error) {
            return res.status(400).json({
                success: false,
                message: error
            });
        }

        // 2. Validate recent error limit
        const limit = Number(req.query.limit || 10);

        if (
            !Number.isInteger(limit) ||
            limit < 1 ||
            limit > 50
        ) {
            return res.status(400).json({
                success: false,
                message: "Limit must be between 1 and 50"
            });
        }

        // 3. Validate optional severity filter
        const allowedSeverities = [
            "info",
            "warning",
            "error",
            "critical"
        ];

        if (req.query.severity) {

            if (!allowedSeverities.includes(req.query.severity)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid severity"
                });
            }

            match.severity = req.query.severity;
        }

        // 4. Only include failed API requests
        match.statusCode = {
            $gte: 400
        };

        // 5. MongoDB Aggregation Pipeline
        const pipeline = [

            // Stage 1: Find failed requests
            {
                $match: match
            },

            // Stage 2: Run multiple analytics
            {
                $facet: {

                    // Overall error statistics
                    summary: [
                        {
                            $group: {
                                _id: null,

                                totalErrors: {
                                    $sum: 1
                                },

                                clientErrors: {
                                    $sum: {
                                        $cond: [
                                            {
                                                $lt: [
                                                    "$statusCode",
                                                    500
                                                ]
                                            },
                                            1,
                                            0
                                        ]
                                    }
                                },

                                serverErrors: {
                                    $sum: {
                                        $cond: [
                                            {
                                                $gte: [
                                                    "$statusCode",
                                                    500
                                                ]
                                            },
                                            1,
                                            0
                                        ]
                                    }
                                },

                                averageResponseTimeMs: {
                                    $avg: "$responseTimeMs"
                                }
                            }
                        },
                        {
                            $project: {
                                _id: 0,
                                totalErrors: 1,
                                clientErrors: 1,
                                serverErrors: 1,
                                averageResponseTimeMs: {
                                    $round: [
                                        "$averageResponseTimeMs",
                                        2
                                    ]
                                }
                            }
                        }
                    ],

                    // Errors grouped by HTTP status
                    byStatusCode: [
                        {
                            $group: {
                                _id: "$statusCode",
                                count: {
                                    $sum: 1
                                }
                            }
                        },
                        {
                            $sort: {
                                count: -1
                            }
                        },
                        {
                            $project: {
                                _id: 0,
                                statusCode: "$_id",
                                count: 1
                            }
                        }
                    ],

                    // Errors grouped by service
                    byService: [
                        {
                            $group: {
                                _id: "$service",
                                count: {
                                    $sum: 1
                                }
                            }
                        },
                        {
                            $sort: {
                                count: -1
                            }
                        },
                        {
                            $project: {
                                _id: 0,
                                service: "$_id",
                                count: 1
                            }
                        }
                    ],

                    // Errors grouped by severity
                    bySeverity: [
                        {
                            $group: {
                                _id: "$severity",
                                count: {
                                    $sum: 1
                                }
                            }
                        },
                        {
                            $sort: {
                                count: -1
                            }
                        },
                        {
                            $project: {
                                _id: 0,
                                severity: "$_id",
                                count: 1
                            }
                        }
                    ],

                    // Most frequently failing endpoints
                    topEndpoints: [
                        {
                            $group: {
                                _id: {
                                    service: "$service",
                                    endpoint: "$endpoint",
                                    method: "$method"
                                },
                                errorCount: {
                                    $sum: 1
                                }
                            }
                        },
                        {
                            $sort: {
                                errorCount: -1
                            }
                        },
                        {
                            $limit: 5
                        },
                        {
                            $project: {
                                _id: 0,
                                service: "$_id.service",
                                endpoint: "$_id.endpoint",
                                method: "$_id.method",
                                errorCount: 1
                            }
                        }
                    ],

                    // Most recent errors
                    recentErrors: [
                        {
                            $sort: {
                                timestamp: -1
                            }
                        },
                        {
                            $limit: limit
                        },
                        {
                            $project: {
                                _id: 1,
                                service: 1,
                                endpoint: 1,
                                method: 1,
                                statusCode: 1,
                                responseTimeMs: 1,
                                severity: 1,
                                message: 1,
                                timestamp: 1
                            }
                        }
                    ]
                }
            }
        ];

        // 6. Execute aggregation
        const results = await Event.aggregate(pipeline);

        const analytics = results[0] || {};

        // Handle empty results
        const summary = analytics.summary?.[0] || {
            totalErrors: 0,
            clientErrors: 0,
            serverErrors: 0,
            averageResponseTimeMs: 0
        };

        // 7. Send response
        return res.status(200).json({

            success: true,

            data: {

                summary,

                byStatusCode:
                    analytics.byStatusCode || [],

                byService:
                    analytics.byService || [],

                bySeverity:
                    analytics.bySeverity || [],

                topEndpoints:
                    analytics.topEndpoints || [],

                recentErrors:
                    analytics.recentErrors || []
            }
        });

    } catch (error) {

        console.error("Error Analytics Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to generate error analytics"
        });
    }
};

const getAlertTrends = async (req, res) => {

    try {

        // 1. Validate days parameter
        const days = Number(req.query.days || 7);

        if (
            !Number.isInteger(days) ||
            days < 1 ||
            days > 90
        ) {
            return res.status(400).json({
                success: false,
                message: "Days must be between 1 and 90"
            });
        }

        // 2. Calculate date range (UTC calendar days)
        const endDate = new Date();

        const startDate = new Date(endDate);

        startDate.setUTCHours(0, 0, 0, 0);

        startDate.setUTCDate(
            startDate.getUTCDate() - (days - 1)
        );

        // 3. MongoDB aggregation pipeline
        const pipeline = [

            {
                $match: {
                    createdAt: {
                        $gte: startDate,
                        $lte: endDate
                    }
                }
            },

            // Group records by date and action
            {
                $group: {

                    _id: {
                        date: {
                            $dateToString: {
                                format: "%Y-%m-%d",
                                date: "$createdAt",
                                timezone: "UTC"
                            }
                        },

                        action: "$action"
                    },

                    count: {
                        $sum: 1
                    }
                }
            },

            // Group actions by date
            {
                $group: {

                    _id: "$_id.date",

                    created: {
                        $sum: {
                            $cond: [
                                {
                                    $eq: [
                                        "$_id.action",
                                        "CREATED"
                                    ]
                                },
                                "$count",
                                0
                            ]
                        }
                    },

                    updated: {
                        $sum: {
                            $cond: [
                                {
                                    $eq: [
                                        "$_id.action",
                                        "UPDATED"
                                    ]
                                },
                                "$count",
                                0
                            ]
                        }
                    },

                    resolved: {
                        $sum: {
                            $cond: [
                                {
                                    $eq: [
                                        "$_id.action",
                                        "RESOLVED"
                                    ]
                                },
                                "$count",
                                0
                            ]
                        }
                    }
                }
            },

            {
                $sort: {
                    _id: 1
                }
            }

        ];

        // 4. Execute aggregation
        const results = await AlertHistory.aggregate(pipeline);

        // 5. Fill missing dates with zero counts
        const resultMap = new Map(
            results.map(item => [item._id, item])
        );

        const trends = [];

        for (let i = 0; i < days; i++) {

            const date = new Date(startDate);

            date.setUTCDate(
                date.getUTCDate() + i
            );

            const dateKey = date
                .toISOString()
                .slice(0, 10);

            const record = resultMap.get(dateKey);

            const created = record?.created || 0;
            const updated = record?.updated || 0;
            const resolved = record?.resolved || 0;

            trends.push({

                date: dateKey,

                created,
                updated,
                resolved,

                total: created + updated + resolved

            });
        }

        // 6. Calculate overall totals
        const totals = trends.reduce(
            (result, item) => {

                result.created += item.created;
                result.updated += item.updated;
                result.resolved += item.resolved;
                result.total += item.total;

                return result;

            },
            {
                created: 0,
                updated: 0,
                resolved: 0,
                total: 0
            }
        );

        // 7. Send response
        return res.status(200).json({

            success: true,

            filters: {
                days,
                from: startDate,
                to: endDate,
                timezone: "UTC"
            },

            totals,

            data: trends

        });

    } catch (error) {

        console.error("Alert Trends Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to generate alert trends"
        });
    }
};



module.exports = {
    getAnalyticsSummary,
    getAnalyticsTimeline,
    getServiceAnalytics,
    getErrorAnalytics,
    getAlertTrends
};