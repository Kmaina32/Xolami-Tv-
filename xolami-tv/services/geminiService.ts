
import { GoogleGenAI, Type } from "@google/genai";
import { Channel } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getSmartRecommendations = async (userPrompt: string, channels: Channel[]) => {
  // We limit the context to a subset of channels for token efficiency
  const channelContext = channels.slice(0, 100).map(c => ({
    id: c.id,
    name: c.name,
    group: c.group
  }));

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Based on the user's request: "${userPrompt}", find the most relevant channels from this list: ${JSON.stringify(channelContext)}. Return only the IDs and a short reason why.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            channelId: { type: Type.STRING },
            reason: { type: Type.STRING }
          },
          required: ["channelId", "reason"]
        }
      }
    }
  });

  try {
    return JSON.parse(response.text);
  } catch (e) {
    console.error("Failed to parse Gemini response", e);
    return [];
  }
};

export const getAIGreeting = async () => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: "Write a very short, witty 1-sentence greeting for a user of Xolami TV, a cinematic streaming app. Mention Xolami and make it feel like a grand opening.",
  });
  return response.text;
};
