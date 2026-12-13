
const axios = require("axios");
const { randomUUID } = require("crypto");
require("dotenv").config();

// API configuration
const API_URL =
    process.env.EVENT_API_URL ||
    "http://localhost:5000/api/events";

// Generator configuration
const EVENT_COUNT = Number(process.env.EVENT_COUNT || 50);
const INTERVAL_MS = Number(process.env.INTERVAL_MS || 1000);

// Available application services
const services = [
    {
        name: "auth-service",
        endpoints: ["/api/login", "/api/register", "/api/logout"]
    },
    {
        name: "user-service",
        endpoints: ["/api/users", "/api/users/profile"]
    },
    {
        name: "payment-service",
        endpoints: ["/api/payments", "/api/payments/verify"]
    },
    {
        name: "notification-service",
        endpoints: ["/api/notifications", "/api/notifications/send"]
    }
];

const methods = ["GET", "POST", "PUT", "DELETE"];

// Select a random item
const randomItem = (items) => {
    return items[Math.floor(Math.random() * items.length)];
};

// Generate realistic response status codes
const generateStatusCode = () => {
    const value = Math.random();

    if (value < 0.85) {
        return randomItem([200, 201, 204]);
    }

    if (value < 0.93) {
        return randomItem([400, 401, 404, 429]);
    }

    return randomItem([500, 502, 503]);
};

// Generate a single event
const generateEvent = () => {

    const service = randomItem(services);
    const endpoint = randomItem(service.endpoints);
    const method = randomItem(methods);

    const statusCode = generateStatusCode();

    // Occasionally simulate unusually slow requests
    const isSlowRequest = Math.random() < 0.05;

    const responseTimeMs = isSlowRequest
        ? Math.floor(Math.random() * 1500) + 1200
        : Math.floor(Math.random() * 450) + 50;

    let severity = "info";
    let message = "Request completed successfully";

    if (statusCode >= 500) {
        severity = "error";
        message = "Internal server error";
    } else if (statusCode >= 400) {
        severity = "warning";
        message = "Client request failed";
    } else if (isSlowRequest) {
        severity = "warning";
        message = "Slow API response detected";
    }

    return {
        eventType: "api_request",
        service: service.name,
        environment: "development",
        endpoint,
        method,
        statusCode,
        responseTimeMs,
        severity,
        message,

        timestamp: new Date().toISOString(),

        metadata: {
            requestId: randomUUID(),
            source: "automated-event-generator",
            simulated: true
        }
    };
};

// Wait between events
const delay = (ms) => {
    return new Promise(resolve => setTimeout(resolve, ms));
};

// Main generator function
const startGenerator = async () => {

    if (
        !Number.isInteger(EVENT_COUNT) ||
        EVENT_COUNT < 1 ||
        !Number.isFinite(INTERVAL_MS) ||
        INTERVAL_MS < 0
    ) {
        throw new Error("Invalid event count or interval configuration");
    }

    console.log("Pulse Analytics Event Generator Started");
    console.log(`Target API: ${API_URL}`);
    console.log(`Total events: ${EVENT_COUNT}`);
    console.log(`Interval: ${INTERVAL_MS} ms`);

    for (let i = 1; i <= EVENT_COUNT; i++) {

        const event = generateEvent();

        try {

            const response = await axios.post(
                API_URL,
                event,
                { timeout: 5000 }
            );

            console.log(
                `[${i}/${EVENT_COUNT}]`,
                response.status,
                "|",
                event.service,
                "|",
                event.statusCode,
                "|",
                event.responseTimeMs + "ms"
            );

        } catch (error) {

            console.error(
                "Event generation failed:",
                error.response?.data || error.message
            );

            throw error;
        }

        if (i < EVENT_COUNT) {
            await delay(INTERVAL_MS);
        }
    }

    console.log("Event generation completed successfully!");
};

// Run generator
startGenerator().catch(error => {
    console.error("Generator stopped:", error.message);
    process.exitCode = 1;
});
