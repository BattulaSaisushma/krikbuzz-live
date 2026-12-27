
const generateCommentary = require("./commentaryService");
const { broadcastCommentary, broadcastBall } = require("../websocket");
const scorePredictions = require("./predictionService");
const prisma = require("../config/db");

async function createBall(data) {
    const ball = await prisma.ball.create({ data });

    // Broadcast the live ball immediately. Never wait for AI.
    broadcastBall(ball);
    console.log("Broadcasting ball:", ball.seq);

    // Score predictions after each completed over.
    if (ball.ball === 6) {
        scorePredictions(
            ball.matchId,
            ball.innings,
            ball.over
        ).catch(error => {
            console.error("Prediction scoring failed:", error);
        });
    }

    // Generate commentary asynchronously for EVERY ball.
    generateCommentary(ball)
        .then(async (commentary) => {
            await prisma.ball.update({
                where: { id: ball.id },
                data: { commentary }
            });

            broadcastCommentary(
                ball.matchId,
                ball.seq,
                commentary
            );

            console.log("Commentary generated:", ball.seq);
        })
        .catch(error => {
            console.error("Commentary generation failed:", error);
        });

    return ball;
}

module.exports = createBall;
