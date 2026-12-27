const prisma = require("../config/db");

const buckets = ["0-5", "6-10", "11+"];

async function scorePredictions(matchId, innings, over) {
    const balls = await prisma.ball.findMany({
        where: {
            matchId,
            innings,
            over
        }
    });

    // An over is complete after six balls in our simulator.
    if (balls.length < 6) return;

    const totalRuns = balls.reduce(
        (sum, ball) => sum + ball.runs,
        0
    );

    let actualBucket;

    if (totalRuns <= 5) {
        actualBucket = "0-5";
    } else if (totalRuns <= 10) {
        actualBucket = "6-10";
    } else {
        actualBucket = "11+";
    }

    const predictions = await prisma.prediction.findMany({
        where: {
            matchId,
            innings,
            over
        }
    });

    for (const prediction of predictions) {
        const predictedIndex = buckets.indexOf(prediction.bucket);
        const actualIndex = buckets.indexOf(actualBucket);

        const points =
            predictedIndex === actualIndex ? 10 :
            Math.abs(predictedIndex - actualIndex) === 1 ? 3 : 0;

        await prisma.prediction.update({
            where: { id: prediction.id },
            data: { points }
        });
    }
}

module.exports = scorePredictions;