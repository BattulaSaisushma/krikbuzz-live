
const createBall = require("./ballService");
const prisma = require("../config/db");

const runningSimulators = new Map();

async function startSimulator(matchId) {
    if (runningSimulators.has(matchId)) {
        return false;
    }

    const latestBall = await prisma.ball.findFirst({
        where: { matchId },
        orderBy: { seq: "desc" }
    });

    let seq = latestBall ? latestBall.seq : 0;

    const generateBall = async () => {
        if (!runningSimulators.has(matchId)) return;

        seq++;

        const runsOptions = [0, 1, 2, 3, 4, 6];
        const runs = runsOptions[
            Math.floor(Math.random() * runsOptions.length)
        ];

        const ballNumber = ((seq - 1) % 6) + 1;
        const overNumber = Math.floor((seq - 1) / 6);

        try {
            await createBall({
                matchId,
                seq,
                innings: 1,
                over: overNumber,
                ball: ballNumber,
                runs,
                commentary: `${runs} runs scored`
            });
        } catch (error) {
            console.error("Ball generation failed:", error);
        }

        if (runningSimulators.has(matchId)) {
            const timer = setTimeout(generateBall, 3000);
            runningSimulators.set(matchId, timer);
        }
    };

    const timer = setTimeout(generateBall, 3000);
    runningSimulators.set(matchId, timer);

    return true;
}

function stopSimulator(matchId) {
    const timer = runningSimulators.get(matchId);

    if (!timer) return false;

    clearTimeout(timer);
    runningSimulators.delete(matchId);

    return true;
}

module.exports = {
    startSimulator,
    stopSimulator
};
