
const express = require("express");
const prisma = require("../config/db");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

const validBuckets = ["0-5", "6-10", "11+"];

// Get upcoming over, prediction history and performance
router.get("/:id/predictions", authMiddleware, async (req, res) => {
    try {
        const { id } = req.params;

        const match = await prisma.match.findUnique({
            where: { id }
        });

        if (!match) {
            return res.status(404).json({
                message: "Match not found"
            });
        }

        const latestBall = await prisma.ball.findFirst({
            where: { matchId: id },
            orderBy: { seq: "desc" }
        });

        const innings = latestBall ? latestBall.innings : 1;
        const upcomingOver = latestBall ? latestBall.over + 1 : 0;

        const predictions = await prisma.prediction.findMany({
            where: {
                userId: req.user.id,
                matchId: id
            },
            orderBy: { createdAt: "desc" }
        });

        const history = await Promise.all(
            predictions.map(async (prediction) => {
                const balls = await prisma.ball.findMany({
                    where: {
                        matchId: id,
                        innings: prediction.innings,
                        over: prediction.over
                    }
                });

                const isComplete = balls.length >= 6;

                const actualRuns = isComplete
                    ? balls.reduce((sum, ball) => sum + ball.runs, 0)
                    : null;

                return {
                    id: prediction.id,
                    innings: prediction.innings,
                    over: prediction.over + 1,
                    bucket: prediction.bucket,
                    actualRuns,
                    points: isComplete ? prediction.points : null,
                    status: isComplete ? "completed" : "pending",
                    createdAt: prediction.createdAt
                };
            })
        );

        const completed = history.filter(
            prediction => prediction.status === "completed"
        );

        const correct = completed.filter(
            prediction => prediction.points === 10
        ).length;

        const incorrect = completed.length - correct;

        const pointsEarned = completed.reduce(
            (sum, prediction) => sum + prediction.points,
            0
        );

        res.json({
            upcoming: {
                innings,
                over: upcomingOver,
                displayOver: upcomingOver + 1,
                status: "OPEN"
            },
            history,
            performance: {
                correct,
                incorrect,
                pointsEarned
            }
        });

    } catch (error) {
        console.error("Prediction fetch error:", error);

        res.status(500).json({
            message: "Failed to fetch predictions"
        });
    }
});


// Submit a prediction
router.post("/:id/predictions", authMiddleware, async (req, res) => {
    try {
        const { id } = req.params;
        const { innings, over, bucket } = req.body;

        if (req.user.role !== "fan") {
            return res.status(403).json({
                message: "Only fans can make predictions"
            });
        }

        if (
            !Number.isInteger(innings) ||
            !Number.isInteger(over) ||
            !validBuckets.includes(bucket)
        ) {
            return res.status(400).json({
                message: "Invalid prediction details"
            });
        }

        const match = await prisma.match.findUnique({
            where: { id }
        });

        if (!match) {
            return res.status(404).json({
                message: "Match not found"
            });
        }

        const latestBall = await prisma.ball.findFirst({
            where: { matchId: id },
            orderBy: { seq: "desc" }
        });

        const currentInnings = latestBall ? latestBall.innings : 1;
        const upcomingOver = latestBall ? latestBall.over + 1 : 0;

        if (
            innings !== currentInnings ||
            over !== upcomingOver
        ) {
            return res.status(409).json({
                message: "This over is no longer available for prediction",
                upcoming: {
                    innings: currentInnings,
                    over: upcomingOver
                }
            });
        }

        const startedBall = await prisma.ball.findFirst({
            where: {
                matchId: id,
                innings,
                over
            }
        });

        if (startedBall) {
            return res.status(400).json({
                message: "Predictions are locked for this over"
            });
        }

        const prediction = await prisma.prediction.create({
            data: {
                userId: req.user.id,
                matchId: id,
                innings,
                over,
                bucket
            }
        });

        res.status(201).json({
            message: "Prediction submitted successfully",
            prediction
        });

    } catch (error) {
        if (error.code === "P2002") {
            return res.status(409).json({
                message: "You have already predicted for this over"
            });
        }

        console.error("Prediction error:", error);

        res.status(500).json({
            message: "Failed to submit prediction"
        });
    }
});

module.exports = router;
