const authMiddleware = require("./middleware/authMiddleware");
const express = require("express");
const cors = require("cors");
require("dotenv").config();
const http = require("http");
const { attachWebSocket } = require("./websocket");
const { startSimulator } = require("./services/simulatorService");
const matchRoutes = require("./routes/matchRoutes");
const predictionRoutes = require("./routes/predictionRoutes");
const leaderboardRoutes = require("./routes/leaderboardRoutes");
const chatRoutes = require("./routes/chatRoutes");
const simulatorRoutes = require("./routes/simulatorRoutes");
const prisma = require("./config/db");
const askMatchRoutes = require("./routes/askMatchRoutes");
const authRoutes = require("./routes/auth");
const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/matches", matchRoutes);
app.use("/api/matches", predictionRoutes);
app.use("/api/simulate", simulatorRoutes);
app.use("/api/matches", leaderboardRoutes);
app.use("/api/matches", chatRoutes);
app.use("/api/matches", askMatchRoutes);
app.get("/api/health", async (req, res) => {
    try {
        await prisma.$connect();

        res.json({
            status: "ok",
            database: "connected"
        });
    } catch (error) {
        res.status(500).json({
            status: "error",
            database: "disconnected"
        });
    }
});
app.get("/api/auth/profile", authMiddleware, async (req, res) => {
    try {
        const user = await prisma.user.findUnique({
            where: {
                id: req.user.id
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true
            }
        });

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.set("Cache-Control", "no-store");
        res.json({
            message: "Profile fetched successfully",
            user
        });

    } catch (error) {
        console.error("Profile fetch error:", error);
        res.status(500).json({
            message: "Failed to fetch profile"
        });
    }
});
const server = http.createServer(app);

// Attach WebSocket to the HTTP server
attachWebSocket(server, prisma);

const PORT = process.env.PORT || 5000;

server.listen(PORT, async () => {
    console.log(`Server running on port ${PORT}`);

    try {
        const demoMatch = await prisma.match.findUnique({
            where: { id: "demo" }
        });

        if (demoMatch) {
            await startSimulator("demo");
            console.log("Demo simulator started automatically");
        }
    } catch (error) {
        console.error("Demo simulator startup failed:", error);
    }
});
