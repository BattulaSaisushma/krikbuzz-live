
const prisma = require("./config/db");

async function cleanup() {
  const matchId = "demo";

  const match = await prisma.match.findUnique({
    where: { id: matchId }
  });

  if (!match) {
    console.log("Demo match not found.");
    return;
  }

  await prisma.$transaction([
    prisma.ball.deleteMany({ where: { matchId } }),
    prisma.prediction.deleteMany({ where: { matchId } })
  ]);

  console.log("Demo match balls and predictions reset.");
}

cleanup()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
