let aiClient;

async function askMatchAI(question, matchData) {
    if (!process.env.GEMINI_API_KEY) {
        throw new Error("Gemini API key is missing");
    }

    if (!aiClient) {
        const { GoogleGenAI } = await import("@google/genai");

        aiClient = new GoogleGenAI({
            apiKey: process.env.GEMINI_API_KEY
        });
    }

    const response = await aiClient.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents: `
You are Krikbuzz Match AI.

Answer the user's question using ONLY the match data provided below.


Rules:
- Use ONLY the match data provided below.
- For questions about a specific over, find that over in overSummaries and report its runs.
- The over numbers shown in overSummaries are already 1-based display numbers.
- For total runs, use totalRuns.
- Do not invent scores, events, players, or statistics.
- If the requested information is not available, clearly say:
  "I don't have enough match data to answer that."
- Keep answers simple and concise.


MATCH DATA:
${JSON.stringify(matchData)}

USER QUESTION:
${question}
`
    });

    return response.text?.trim() ||
        "I don't have enough match data to answer that.";
}

module.exports = askMatchAI;