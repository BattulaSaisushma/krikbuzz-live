
const express = require("express");
const prisma = require("../config/db");
const authMiddleware = require("../middleware/authMiddleware");
const askMatchAI = require("../services/askMatchService");

const router = express.Router();

router.post("/:id/ask", authMiddleware, async (req, res) => {
    try {
        const { id } = req.params;
        const { question } = req.body;

        if (!question || typeof question !== "string" || !question.trim()) {
            return res.status(400).json({
                message: "Question is required"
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

        const balls = await prisma.ball.findMany({
            where: { matchId: id },
            orderBy: { seq: "asc" }
        });

        // Calculate total runs
        const totalRuns = balls.reduce(
            (sum, ball) => sum + ball.runs, 0
        );
        console.log("TOTAL MATCH RUNS:", totalRuns);
        // Calculate runs scored in each innings and over
        const overSummaries = {};

        for (const ball of balls) {
            const key = `${ball.innings}-${ball.over}`;

            if (!overSummaries[key]) {
                overSummaries[key] = {
                    innings: ball.innings,
                    over: ball.over + 1,
                    runs: 0,
                    balls: 0
                };
            }

            overSummaries[key].runs += ball.runs;
            overSummaries[key].balls += 1;
        }

        const summaries = Object.values(overSummaries);
        console.log(
    "26th over individual balls:",
    balls.filter(ball => ball.innings === 1 && ball.over === 25)
        .map(ball => ({
            seq: ball.seq,
            ball: ball.ball,
            runs: ball.runs
        }))
);
        const matchData = {
            matchName: match.name,
            status: match.status,
            totalRuns,
            totalBalls: balls.length,
            overSummaries: summaries,
            recentBalls: balls.slice(-12).map(ball => ({
                innings: ball.innings,
                over: ball.over + 1,
                ball: ball.ball,
                runs: ball.runs,
                commentary: ball.commentary
            }))
        };

        const normalizedQuestion = question.trim().toLowerCase();

        // Identify requested over
        const ordinalWords = {
            first: 1,
            second: 2,
            third: 3,
            fourth: 4,
            fifth: 5,
            sixth: 6,
            seventh: 7,
            eighth: 8,
            ninth: 9,
            tenth: 10
        };

        const wordMatch = normalizedQuestion.match(
            /\b(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth)\s+over\b/
        );

        const numberMatch =
            normalizedQuestion.match(/\b(\d+)(?:st|nd|rd|th)?\s+over\b/) ||
            normalizedQuestion.match(/\bover\s+(\d+)\b/);

        let requestedOver = null;

        if (wordMatch) {
            requestedOver = ordinalWords[wordMatch[1]];
        } else if (numberMatch) {
            requestedOver = Number(numberMatch[1]);
        }

        let answer;

        // Total match runs
        const asksTotalRuns =
            normalizedQuestion.includes("total runs") ||
            normalizedQuestion.includes("overall runs") ||
            (
                normalizedQuestion.includes("how many runs") &&
                normalizedQuestion.includes("match")
            );

        if (asksTotalRuns) {
            answer = `A total of ${totalRuns} runs have been scored in this match.`;

        // Latest recorded over
        } else if (normalizedQuestion.includes("last over")) {
            const latest = summaries[summaries.length - 1];

            answer = latest
                ? `${latest.runs} runs were scored in the latest recorded over (${latest.over}th over, innings ${latest.innings}).`
                : "I don't have enough match data to answer that.";

        // Specific over
        } else if (requestedOver !== null) {
            const requestedSummary = summaries.find(
    item => item.over === requestedOver &&
            item.innings === 1
);
    answer = requestedSummary
    ? `${requestedSummary.runs} runs were scored in the ${requestedOver}th over.`
    : "I don't have enough match data to answer that.";

        // Other questions
        } else {
            answer = await askMatchAI(question.trim(), matchData);
        }

        res.json({ answer });

    } catch (error) {
        console.error("Ask Match AI error:", error);

        res.status(500).json({
            message: "Failed to answer your question"
        });
    }
});

module.exports = router;
