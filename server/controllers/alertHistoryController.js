
const AlertHistory = require("../models/AlertHistory");

// GET: Retrieve alert history
const getAlertHistory = async (req, res) => {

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

        if (req.query.service) {
            filter.service = req.query.service;
        }

        if (req.query.action) {
            filter.action = req.query.action.toUpperCase();
        }

        if (req.query.type) {
            filter.type = req.query.type.toUpperCase();
        }

        const skip = (page - 1) * limit;

        const [history, total] = await Promise.all([

            AlertHistory.find(filter)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),

            AlertHistory.countDocuments(filter)

        ]);

        res.status(200).json({
            success: true,
            count: history.length,

            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            },

            data: history
        });

    } catch (error) {

        console.error("Get Alert History Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve alert history"
        });
    }
};

module.exports = {
    getAlertHistory
};
