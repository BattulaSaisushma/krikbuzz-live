
let aiClient;
let quotaExceeded = false;

async function generateCommentary(ball) {
    const fallback = `${ball.runs} runs scored in this delivery.`;

    if (quotaExceeded || !process.env.GEMINI_API_KEY) {
        return fallback;
    }

    try {
        if (!aiClient) {
            const { GoogleGenAI } = await import("@google/genai");

            aiClient = new GoogleGenAI({
                apiKey: process.env.GEMINI_API_KEY,
                httpOptions: {
                    timeout: 10000,
                    retryOptions: { attempts: 1 }
                }
            });
        }

        const contents = `
You are a live cricket commentator.

Generate exactly one short commentary sentence using ONLY these delivery details.

Innings: ${ball.innings}
Over: ${ball.over + 1}
Ball: ${ball.ball}
Runs scored: ${ball.runs}

Rules:
- Do not invent player names, wickets, boundaries or match events.
- Do not assume anything that is not provided.
- Keep the sentence short and natural.
`;

        const response = await aiClient.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents
        });
        return response.text?.trim() || fallback;


    } catch (error) {
        console.error("Gemini commentary failed:", error.status || error.message);

        if (error.status === 429) {
            quotaExceeded = true;
            console.log("Gemini quota exceeded. Using fallback commentary.");
        }

        return fallback;
    }
}

module.exports = generateCommentary;
