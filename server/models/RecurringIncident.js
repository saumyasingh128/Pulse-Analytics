
const mongoose = require("mongoose");

const recurringIncidentSchema = new mongoose.Schema(
    {
        fingerprint: {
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

        severity: {
            type: String,
            enum: ["low", "medium", "high", "critical"],
            default: "medium"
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

// Index for filtering active and resolved incidents
recurringIncidentSchema.index({ status: 1, lastSeen: -1 });

// Index for severity-based filtering
recurringIncidentSchema.index({ severity: 1, status: 1 });

module.exports = mongoose.model(
    "RecurringIncident",
    recurringIncidentSchema
);
