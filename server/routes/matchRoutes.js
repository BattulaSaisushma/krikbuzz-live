
const express = require("express");
const prisma = require("../config/db");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// Get all matches
router.get("/", authMiddleware, async (req, res) => {
    try {
        const matches = await prisma.match.findMany({
            orderBy: {
                createdAt: "desc"
            }
        });

        res.json(matches);
    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch matches"
        });
    }
});

// Get balls after a particular sequence number
router.get("/:id/balls", authMiddleware, async (req, res) => {
    try {
        const { id } = req.params;
        const since = Number(req.query.since || 0);

        if (!Number.isInteger(since) || since < 0) {
            return res.status(400).json({
                message: "Invalid since value"
            });
        }

        const balls = await prisma.ball.findMany({
            where: {
                matchId: id,
                seq: {
                    gt: since
                }
            },
            orderBy: {
                seq: "asc"
            }
        });

        res.json(balls);
    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch balls"
        });
    }
});

module.exports = router;
