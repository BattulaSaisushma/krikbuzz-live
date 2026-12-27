
const WebSocket = require("ws");

const clients = new Map();

function attachWebSocket(server, prisma) {
    const wss = new WebSocket.Server({ noServer: true });

    server.on("upgrade", (request, socket, head) => {
        const url = new URL(request.url, "http://localhost");

        if (url.pathname !== "/ws") {
            socket.destroy();
            return;
        }

        wss.handleUpgrade(request, socket, head, (ws) => {
            wss.emit("connection", ws, request);
        });
    });

    wss.on("connection", async (ws, request) => {
        const url = new URL(request.url, "http://localhost");

        const matchId = url.searchParams.get("matchId");
        const since = Number(url.searchParams.get("since") || 0);

        if (!matchId || !Number.isInteger(since) || since < 0) {
            ws.close(1008, "Invalid matchId or since");
            return;
        }

        if (!clients.has(matchId)) {
            clients.set(matchId, new Set());
        }

        const client = {
    ws,
    replaying: true,
    pending: [],
    pendingCommentary: [],
    lastSeq: since
};

        clients.get(matchId).add(client);

        ws.on("close", () => {
            clients.get(matchId)?.delete(client);
        });

        try {
            const missedBalls = await prisma.ball.findMany({
                where: {
                    matchId,
                    seq: { gt: since }
                },
                orderBy: { seq: "asc" }
            });

            // Replay missed balls first
            for (const ball of missedBalls) {
                if (ws.readyState !== WebSocket.OPEN) return;

                ws.send(JSON.stringify({
                    type: "ball",
                    ...ball
                }));

                client.lastSeq = ball.seq;
            }

            // Send live balls received during replay
            client.pending.sort((a, b) => a.seq - b.seq);

            for (const ball of client.pending) {
                if (ball.seq > client.lastSeq &&
                    ws.readyState === WebSocket.OPEN) {

                    ws.send(JSON.stringify({
                        type: "ball",
                        ...ball
                    }));

                    client.lastSeq = ball.seq;
                }
            }

            client.pending = [];
client.replaying = false;

// Send commentary updates received during replay
for (const item of client.pendingCommentary) {
    if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({
            type: "commentary",
            seq: item.seq,
            commentary: item.commentary
        }));
    }
}

client.pendingCommentary = [];

        } catch (error) {
            ws.close(1011, "Unable to load missed balls");
        }
    });
}

// Call this whenever a new ball is saved
function broadcastBall(ball) {
    const matchClients = clients.get(ball.matchId);

    if (!matchClients) return;

    for (const client of matchClients) {
        if (client.replaying) {
            client.pending.push(ball);
        } else if (
            ball.seq > client.lastSeq &&
            client.ws.readyState === WebSocket.OPEN
        ) {
            client.ws.send(JSON.stringify({
                type: "ball",
                ...ball
            }));

            client.lastSeq = ball.seq;
        }
    }
}

function broadcastCommentary(matchId, seq, commentary) {
    const matchClients = clients.get(matchId);

    if (!matchClients) return;

    for (const client of matchClients) {
        if (client.replaying) {
            client.pendingCommentary.push({
                seq,
                commentary
            });
        } else if (client.ws.readyState === WebSocket.OPEN) {
            client.ws.send(JSON.stringify({
                type: "commentary",
                seq,
                commentary
            }));
        }
    }
}
// Broadcast chat messages to all users in the same match
function broadcastChat(matchId, chatMessage) {
    const matchClients = clients.get(matchId);

    if (!matchClients) return;

    for (const client of matchClients) {
        if (client.ws.readyState === WebSocket.OPEN) {
            client.ws.send(JSON.stringify({
                type: "chat",
                chatMessage
            }));
        }
    }
}

module.exports = {
    attachWebSocket,
    broadcastBall,
    broadcastCommentary,
    broadcastChat
};