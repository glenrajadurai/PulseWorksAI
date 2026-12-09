import { GoogleGenAI } from "@google/genai";

export async function analyzeContent(content) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        throw new Error("GEMINI_API_KEY is not configured.");
    }

    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents: content,
    });
    const result = response.text?.trim();
    if (!result) {
        throw new Error("Gemini returned an empty response.");
    }
    return result;
}