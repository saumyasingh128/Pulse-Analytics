const express = require("express");

const {
    createEvent,
    getEvents,
    getEventById
} = require("../controllers/eventController");

const router = express.Router();

// Create an event
router.post("/", createEvent);

// Retrieve all events
router.get("/", getEvents);

// Retrieve one event by ID
router.get("/:id", getEventById);

module.exports = router;