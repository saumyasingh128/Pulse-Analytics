
const mongoose = require("mongoose");

const alertHistorySchema = new mongoose.Schema(
    {
        alertId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Alert",
            required: true,
            index: true
        },

        action: {
            type: String,
            enum: ["CREATED", "UPDATED", "RESOLVED"],
            required: true
        },

        type: {
            type: String,
            required: true
        },

        service: {
            type: String,
            required: true
        },

        environment: {
            type: String,
            required: true
        },

        severity: {
            type: String,
            required: true
        },

        message: {
            type: String,
            required: true
        },

        threshold: Number,

        actualValue: Number,

        resolved: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);

alertHistorySchema.index({ createdAt: -1 });

module.exports = mongoose.model(
    "AlertHistory",
    alertHistorySchema
);
