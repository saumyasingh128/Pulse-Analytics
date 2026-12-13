
const mongoose = require("mongoose");
const Alert = require("../models/Alert");
const AlertHistory = require("../models/AlertHistory");


// GET: Retrieve all alerts
const getAlerts = async (req, res) => {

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

        // Filter by resolved status
        if (req.query.resolved !== undefined) {

            if (!["true", "false"].includes(req.query.resolved)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid resolved parameter"
                });
            }

            filter.resolved = req.query.resolved === "true";
        }

        // Filter by severity
        if (req.query.severity) {

            const allowedSeverities = [
                "low",
                "medium",
                "high",
                "critical"
            ];

            if (!allowedSeverities.includes(req.query.severity)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid severity"
                });
            }

            filter.severity = req.query.severity;
        }

        // Filter by service
        if (req.query.service) {
            filter.service = req.query.service.trim();
        }

        const skip = (page - 1) * limit;

        const [alerts, total] = await Promise.all([

            Alert.find(filter)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),

            Alert.countDocuments(filter)

        ]);

        return res.status(200).json({

            success: true,

            count: alerts.length,

            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            },

            data: alerts

        });

    } catch (error) {

        console.error("Get Alerts Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve alerts"
        });

    }

};


// PATCH: Resolve an alert
const resolveAlert = async (req, res) => {

    try {

        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid alert ID"
            });
        }

        const alert = await Alert.findById(id);

        if (!alert) {
            return res.status(404).json({
                success: false,
                message: "Alert not found"
            });
        }

        if (alert.resolved) {
            return res.status(200).json({
                success: true,
                message: "Alert is already resolved",
                data: alert
            });
        }

        alert.resolved = true;
        alert.resolvedAt = new Date();

        await alert.save();
        await AlertHistory.create({
    alertId: alert._id,
    action: "RESOLVED",
    type: alert.type,
    service: alert.service,
    environment: alert.environment,
    severity: alert.severity,
    message: alert.message,
    threshold: alert.threshold,
    actualValue: alert.actualValue,
    resolved: alert.resolved
});

        // Notify connected dashboard clients
        const io = req.app.get("io");

        if (io) {
            io.emit("alert-updated", alert.toObject());
        }

        return res.status(200).json({

            success: true,

            message: "Alert resolved successfully",

            data: alert

        });

    } catch (error) {

        console.error("Resolve Alert Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to resolve alert"
        });

    }

};


module.exports = {
    getAlerts,
    resolveAlert
};
