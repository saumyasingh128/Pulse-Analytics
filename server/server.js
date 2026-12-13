require("dotenv").config();
const eventRoutes = require("./routes/eventRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const alertRoutes = require("./routes/alertRoutes");
const alertHistoryRoutes = require("./routes/alertHistoryRoutes");
const recurringIncidentRoutes = require("./routes/recurringIncidentRoutes");
const incidentCorrelationRoutes = require("./routes/incidentCorrelationRoutes");

const express = require("express");
const http = require("http");
const cors = require("cors");

const { Server } = require("socket.io");

const connectDB = require("./config/db");

const app = express();

const server = http.createServer(app);

const allowedOrigin =
    process.env.CLIENT_URL || "http://localhost:5173";

// Middleware
app.use(cors({
    origin: allowedOrigin
}));

app.use(express.json({
    limit: "1mb"
}));


// Socket.IO configuration
const io = new Server(server, {
    cors: {
        origin: allowedOrigin,
        methods: ["GET", "POST"]
    }
});

// Make Socket.IO accessible to our routes
app.set("io", io);
app.use("/api/events", eventRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/alerts", alertRoutes);
app.use("/api/alert-history", alertHistoryRoutes);
app.use("/api/recurring-incidents", recurringIncidentRoutes);
app.use("/api/incident-correlations", incidentCorrelationRoutes);

// Health check route
app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Pulse Analytics API is running"
    });
});

// Socket connection
io.on("connection", (socket) => {

    console.log("Client connected:", socket.id);

    socket.on("disconnect", () => {
        console.log("Client disconnected:", socket.id);
    });

});

// Start server
const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {

        await connectDB();

        server.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();