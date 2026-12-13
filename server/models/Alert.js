
const mongoose = require("mongoose");

const alertSchema = new mongoose.Schema(
    {
        type: {
            type: String,
            enum: [
                "ERROR_SPIKE",
                "SLOW_API",
                "UNUSUAL_ACTIVITY",
                "SERVICE_HEALTH"
            ],
            required: true
        },

        service: {
            type: String,
            required: true,
            trim: true
        },

        environment: {
            type: String,
            enum: [
                "development",
                "staging",
                "production"
            ],
            default: "development"
        },

        message: {
            type: String,
            required: true
        },

        severity: {
            type: String,
            enum: [
                "low",
                "medium",
                "high",
                "critical"
            ],
            default: "medium"
        },

        threshold: {
            type: Number
        },

        actualValue: {
            type: Number
        },

        resolved: {
            type: Boolean,
            default: false
        },

        resolvedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);


// Existing indexes
alertSchema.index({
    resolved: 1,
    createdAt: -1
});

alertSchema.index({
    service: 1,
    environment: 1,
    type: 1,
    resolved: 1
});


// Prevent duplicate unresolved alerts
alertSchema.index(
    {
        type: 1,
        service: 1,
        environment: 1
    },
    {
        unique: true,
        partialFilterExpression: {
            resolved: false
        }
    }
);


module.exports = mongoose.model("Alert", alertSchema);
