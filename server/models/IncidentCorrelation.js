
const mongoose = require("mongoose");

const incidentCorrelationSchema = new mongoose.Schema(
    {
        correlationId: {
            type: String,
            required: true,
            unique: true,
            index: true
        },

        title: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String,
            default: "",
            trim: true
        },

        alerts: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Alert"
            }
        ],

        services: [
            {
                type: String,
                trim: true
            }
        ],

        environment: {
            type: String,
            enum: ["development", "staging", "production"],
            required: true
        },

        severity: {
            type: String,
            enum: ["low", "medium", "high", "critical"],
            default: "medium"
        },

        correlationReason: {
            type: String,
            default: ""
        },

        occurrenceCount: {
            type: Number,
            default: 1,
            min: 1
        },

        firstSeen: {
            type: Date,
            default: Date.now
        },

        lastSeen: {
            type: Date,
            default: Date.now
        },

        status: {
            type: String,
            enum: ["active", "resolved"],
            default: "active"
        }
    },
    {
        timestamps: true
    }
);

// Index for filtering active and resolved correlations
incidentCorrelationSchema.index({
    status: 1,
    lastSeen: -1
});

// Index for environment and severity filtering
incidentCorrelationSchema.index({
    environment: 1,
    severity: 1
});

// Index for searching by affected services
incidentCorrelationSchema.index({
    services: 1
});

module.exports = mongoose.model(
    "IncidentCorrelation",
    incidentCorrelationSchema
);
