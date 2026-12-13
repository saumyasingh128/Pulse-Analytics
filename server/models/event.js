
const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema({

    // Type of event
    eventType: {
        type: String,
        enum: [
            "api_request",
            "application_error",
            "system_event"
        ],
        required: true
    },

    // Name of the monitored service
    service: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100
    },

    // Application environment
    environment: {
        type: String,
        enum: ["development", "staging", "production"],
        default: "development"
    },

    // API endpoint
    endpoint: {
        type: String,
        trim: true,
        maxlength: 300,
        required: function () {
            return this.eventType === "api_request";
        }
    },

    // HTTP method
    method: {
        type: String,
        enum: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "OTHER"],
        required: function () {
            return this.eventType === "api_request";
        }
    },

    // HTTP response status
    statusCode: {
        type: Number,
        min: 100,
        max: 599,
        required: function () {
            return this.eventType === "api_request";
        }
    },

    // API response time
    responseTimeMs: {
        type: Number,
        min: 0,
        required: function () {
            return this.eventType === "api_request";
        }
    },

    // Event importance
    severity: {
        type: String,
        enum: ["info", "warning", "error", "critical"],
        default: "info"
    },

    // Event description
    message: {
        type: String,
        trim: true,
        maxlength: 1000
    },

    // Time when event actually occurred
    timestamp: {
        type: Date,
        default: Date.now,
        required: true
    },

    // Time when event was received by our platform
    ingestedAt: {
        type: Date,
        default: Date.now
    },

    // Additional flexible information
    metadata: {
        type: mongoose.Schema.Types.Mixed,
        default: () => ({})
    }

}, {
    versionKey: false
});


// DATABASE INDEXES

// 1. Fast chronological event retrieval
eventSchema.index({ timestamp: -1 });

// 2. Filter events belonging to a service
eventSchema.index({ service: 1, timestamp: -1 });

// 3. Filter events by event type
eventSchema.index({ eventType: 1, timestamp: -1 });


const Event = mongoose.model("Event", eventSchema);

module.exports = Event;
