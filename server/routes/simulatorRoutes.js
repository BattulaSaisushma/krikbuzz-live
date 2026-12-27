
const express = require("express");
const prisma = require("../config/db");

const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const {
    startSimulator,
    stopSimulator
} = require("../services/simulatorService");

const router = express.Router();

// Start simulator - Admin only
router.post("/", authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const { matchId } = req.body;

        if (!matchId) {
            return res.status(400).json({
                message: "Match ID is required"
            });
        }

        const match = await prisma.match.findUnique({
            where: { id: matchId }
        });

        if (!match) {
            return res.status(404).json({
                message: "Match not found"
            });
        }

        const started = await startSimulator(matchId);

        if (!started) {
            return res.status(409).json({
                message: "Simulator is already running"
            });
        }

        res.json({
            message: "Simulator started successfully"
        });
    } catch (error) {
    console.error("Simulator start error:", error);
    res.status(500).json({
        message: "Failed to start simulator",
        error: error.message
    });
}
});

// Stop simulator - Admin only
router.delete("/", authMiddleware, adminMiddleware, (req, res) => {
    const { matchId } = req.body;

    if (!matchId) {
        return res.status(400).json({
            message: "Match ID is required"
        });
    }

    const stopped = stopSimulator(matchId);

    res.json({
        message: stopped
            ? "Simulator stopped successfully"
            : "Simulator was not running"
    });
});

module.exports = router;
