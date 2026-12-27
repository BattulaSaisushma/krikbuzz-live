const express = require("express");
const prisma = require("../config/db");

const router = express.Router();

router.get("/:id/leaderboard", async (req, res) => {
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

        const leaderboard = await prisma.prediction.groupBy({
            by: ["userId"],
            where: {
                matchId: id
            },
            _sum: {
                points: true
            },
            orderBy: {
                _sum: {
                    points: "desc"
                }
            }
        });

        const users = await prisma.user.findMany({
            where: {
                id: {
                    in: leaderboard.map(item => item.userId)
                }
            },
            select: {
                id: true,
                name: true
            }
        });

        const result = leaderboard.map((item, index) => {
            const user = users.find(u => u.id === item.userId);

            return {
                rank: index + 1,
                userId: item.userId,
                name: user?.name,
                points: item._sum.points || 0
            };
        });

        res.json(result);

    } catch (error) {
        console.error("Leaderboard error:", error);

        res.status(500).json({
            message: "Failed to fetch leaderboard"
        });
    }
});

module.exports = router;