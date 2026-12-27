
const moderateMessage = require("../services/geminiService");
const express = require("express");
const prisma = require("../config/db");
const authMiddleware = require("../middleware/authMiddleware");
const { broadcastChat } = require("../websocket");

const router = express.Router();
const messageLimits = new Map();

function chatRateLimit(req, res, next) {
    const userId = req.user.id;
    const now = Date.now();

    const userData = messageLimits.get(userId) || {
        count: 0,
        startTime: now
    };

    if (now - userData.startTime >= 10000) {
        userData.count = 0;
        userData.startTime = now;
    }

    if (userData.count >= 5) {
        return res.status(429).json({
            message: "Too many messages. Please wait 10 seconds."
        });
    }

    userData.count++;
    messageLimits.set(userId, userData);

    next();
}

// Get previous chat messages
router.get("/:id/chat", authMiddleware, async (req, res) => {
    try {
        const { id } = req.params;

        const messages = await prisma.chatMessage.findMany({
            where: { matchId: id },
            include: {
                user: {
                    select: {
                        id: true,
                        name: true
                    }
                }
            },
            orderBy: {
                createdAt: "asc"
            },
            take: 100
        });

        res.json(messages);
    } catch (error) {
        console.error("Chat history error:", error);
        res.status(500).json({
            message: "Failed to load chat history"
        });
    }
});

// Send a chat message
router.post(
    "/:id/chat",
    authMiddleware,
    chatRateLimit,
    async (req, res) => {
        try {
            const { id } = req.params;
            const { message } = req.body;

            if (!message || typeof message !== "string" || !message.trim()) {
                return res.status(400).json({
                    message: "Message is required"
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

            // Gemini AI moderation
            let isAllowed;

            try {
                isAllowed = await moderateMessage(message.trim());
            } catch (error) {
                console.error("Gemini moderation error:", error);

                return res.status(503).json({
                    message: "Chat moderation is temporarily unavailable. Please try again."
                });
            }

            if (!isAllowed) {
                return res.status(422).json({
                    message: "Your message was blocked by AI moderation."
                });
            }

            // Save message and include sender details
            const chatMessage = await prisma.chatMessage.create({
                data: {
                    userId: req.user.id,
                    matchId: id,
                    message: message.trim()
                },
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true
                        }
                    }
                }
            });

            // Broadcast to all connected users
            broadcastChat(id, chatMessage);

            res.status(201).json({
                message: "Chat message sent successfully",
                chatMessage
            });

        } catch (error) {
            console.error("Chat error:", error);

            res.status(500).json({
                message: "Failed to send chat message"
            });
        }
    }
);

module.exports = router;
