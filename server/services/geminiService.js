
let aiClient;

async function moderateMessage(message) {
    if (!process.env.GEMINI_API_KEY) {
        throw new Error("Gemini API key is missing");
    }

    if (!aiClient) {
        const { GoogleGenAI } = await import("@google/genai");

        aiClient = new GoogleGenAI({
            apiKey: process.env.GEMINI_API_KEY,
            httpOptions: {
                timeout: 15000,
                retryOptions: {
                    attempts: 1
                }
            }
        });
    }

    const startTime = Date.now();

const response = await aiClient.models.generateContent({
    model: "gemini-3.5-flash-lite",
    contents: `Classify this chat message.

Block hate speech, threats, harassment and abusive targeted insults.
Allow normal conversation, cricket discussions and friendly banter.

Reply with only ALLOW or BLOCK.

Message: ${message}`
});

console.log(
    `Gemini moderation time: ${Date.now() - startTime} ms`
);

    const result = response.text?.trim().toUpperCase();

    if (result !== "ALLOW" && result !== "BLOCK") {
        throw new Error("Invalid Gemini moderation response");
    }

    return result === "ALLOW";
}

module.exports = moderateMessage;
