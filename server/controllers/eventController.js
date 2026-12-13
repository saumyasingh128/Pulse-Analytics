
const mongoose = require("mongoose");
const Event = require("../models/event");
const { processEvent } = require("../services/alertService");

// Escape special characters in search strings
const escapeRegex = (value) => {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};


// POST: Create and save a new event
const createEvent = async (req, res) => {

    try {

        const body = req.body;

        if (
            !body ||
            typeof body !== "object" ||
            Array.isArray(body)
        ) {
            return res.status(400).json({
                success: false,
                message: "Request body must be a JSON object"
            });
        }

        // Allow only permitted event fields
        const eventData = {
            eventType: body.eventType,
            service: body.service,
            environment: body.environment,
            endpoint: body.endpoint,
            method: body.method,
            statusCode: body.statusCode,
            responseTimeMs: body.responseTimeMs,
            severity: body.severity,
            message: body.message,
            timestamp: body.timestamp,
            metadata: body.metadata
        };

        // Validate metadata
        if (
            body.metadata !== undefined &&
            (
                body.metadata === null ||
                typeof body.metadata !== "object" ||
                Array.isArray(body.metadata)
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Metadata must be a JSON object"
            });
        }

        // Save event in MongoDB
        const event = await Event.create(eventData);

        // Get Socket.IO instance
        const io = req.app.get("io");

        // Return successful response immediately
        res.status(201).json({
            success: true,
            message: "Event created successfully",
            data: event
        });

        // Broadcast newly stored event
        if (io) {
            try {
                io.emit("new-event", event.toObject());
            } catch (error) {
                console.error("Event Broadcast Error:", error);
            }
        }

        // Process event for intelligent alert detection in the background

processEvent(event)
    .then(results => {

        if (!io || !Array.isArray(results)) {
            return;
        }

        results.forEach(result => {

            const alertData = result.alert.toObject();

            if (result.action === "created") {
                io.emit("new-alert", alertData);
            } else {
                io.emit("alert-updated", alertData);
            }

        });

    })
    .catch(error => {

        console.error("Alert Processing Error:", error);

    });


        return;

    } catch (error) {

        if (
            error.name === "ValidationError" ||
            error.name === "CastError"
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid event data",
                errors: error.name === "ValidationError"
                    ? Object.values(error.errors).map(
                        e => e.message
                    )
                    : [error.message]
            });
        }

        console.error("Create Event Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });

    }
};


// GET: Retrieve events with search, filters and pagination
const getEvents = async (req, res) => {

    try {

        // 1. Pagination validation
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
                message: "Page must be positive and limit must be between 1 and 100"
            });
        }

        // 2. Initialize MongoDB filter
        const filter = {};


        // 3. Search by service
        if (req.query.service) {

            if (typeof req.query.service !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Invalid service parameter"
                });
            }

            filter.service = req.query.service.trim();

        }


        // 4. Filter by environment
        if (req.query.environment) {

            const allowedEnvironments = [
                "development",
                "staging",
                "production"
            ];

            if (
                typeof req.query.environment !== "string" ||
                !allowedEnvironments.includes(req.query.environment)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid environment"
                });
            }

            filter.environment = req.query.environment;

        }


        // 5. Filter by event type
        if (req.query.eventType) {

            const allowedTypes = [
                "api_request",
                "application_error",
                "system_event"
            ];

            if (
                typeof req.query.eventType !== "string" ||
                !allowedTypes.includes(req.query.eventType)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid event type"
                });
            }

            filter.eventType = req.query.eventType;

        }


        // 6. Filter by severity
        if (req.query.severity) {

            const allowedSeverities = [
                "info",
                "warning",
                "error",
                "critical"
            ];

            if (
                typeof req.query.severity !== "string" ||
                !allowedSeverities.includes(req.query.severity)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid severity"
                });
            }

            filter.severity = req.query.severity;

        }


        // 7. Filter by HTTP method
        if (req.query.method) {

            const allowedMethods = [
                "GET",
                "POST",
                "PUT",
                "PATCH",
                "DELETE",
                "OPTIONS",
                "OTHER"
            ];

            if (typeof req.query.method !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Invalid HTTP method"
                });
            }

            const method = req.query.method.toUpperCase();

            if (!allowedMethods.includes(method)) {
                return res.status(400).json({
                    success: false,
                    message: "Unsupported HTTP method"
                });
            }

            filter.method = method;

        }


        // 8. Filter by HTTP status code
        if (req.query.statusCode !== undefined) {

            const statusCode = Number(req.query.statusCode);

            if (
                req.query.statusCode === "" ||
                !Number.isInteger(statusCode) ||
                statusCode < 100 ||
                statusCode > 599
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid HTTP status code"
                });
            }

            filter.statusCode = statusCode;

        }


        // 9. Search by endpoint
        if (req.query.endpoint) {

            if (typeof req.query.endpoint !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Invalid endpoint search"
                });
            }

            const endpoint = req.query.endpoint.trim();

            if (endpoint.length > 300) {
                return res.status(400).json({
                    success: false,
                    message: "Endpoint search is too long"
                });
            }

            if (endpoint) {

                filter.endpoint = {
                    $regex: escapeRegex(endpoint),
                    $options: "i"
                };

            }

        }


        // 10. General keyword search
        if (req.query.q !== undefined) {

            if (typeof req.query.q !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Invalid search query"
                });
            }

            const search = req.query.q.trim();

            if (search.length > 100) {
                return res.status(400).json({
                    success: false,
                    message: "Search query is too long"
                });
            }

            if (search) {

                const regex = {
                    $regex: escapeRegex(search),
                    $options: "i"
                };

                filter.$or = [
                    { service: regex },
                    { endpoint: regex },
                    { message: regex },
                    { method: regex }
                ];

            }

        }


        // 11. Date range filtering
        const { from, to } = req.query;

        if (from || to) {

            if (
                (from !== undefined && typeof from !== "string") ||
                (to !== undefined && typeof to !== "string")
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid date filter"
                });
            }

            const startDate = from ? new Date(from) : null;
            const endDate = to ? new Date(to) : null;

            if (
                (startDate && Number.isNaN(startDate.getTime())) ||
                (endDate && Number.isNaN(endDate.getTime()))
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid date filter"
                });
            }

            if (
                startDate &&
                endDate &&
                startDate > endDate
            ) {
                return res.status(400).json({
                    success: false,
                    message: "'from' must not be later than 'to'"
                });
            }

            filter.timestamp = {};

            if (startDate) {
                filter.timestamp.$gte = startDate;
            }

            if (endDate) {
                filter.timestamp.$lte = endDate;
            }

        }


        // 12. Calculate pagination
        const skip = (page - 1) * limit;


        // 13. Retrieve events and total count together
        const [events, total] = await Promise.all([

            Event.find(filter)
                .sort({
                    timestamp: -1,
                    _id: -1
                })
                .skip(skip)
                .limit(limit)
                .lean(),

            Event.countDocuments(filter)

        ]);


        // 14. Return API response
        return res.status(200).json({

            success: true,

            count: events.length,

            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            },

            data: events

        });

    } catch (error) {

        console.error("Get Events Error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not retrieve events"
        });

    }

};


// GET: Retrieve an individual event by ID
const getEventById = async (req, res) => {

    try {

        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid event ID"
            });
        }

        const event = await Event.findById(id).lean();

        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found"
            });
        }

        return res.status(200).json({
            success: true,
            data: event
        });

    } catch (error) {

        console.error("Get Event Error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not retrieve event"
        });

    }

};


module.exports = {
    createEvent,
    getEvents,
    getEventById
};
