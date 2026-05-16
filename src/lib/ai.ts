import { GoogleGenerativeAI } from '@google/generative-ai';

const apiKey = process.env.GOOGLE_API_KEY;
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

export async function getAISuggestions(trackName: string, artistName: string) {
  if (!genAI) {
    console.warn('AI Suggestions: GOOGLE_API_KEY is missing. Skipping AI logic.');
    return null;
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-flash-latest' });

    const prompt = `
      You are a music expert. I like the song "${trackName}" by "${artistName}".
      Suggest 5 similar artists that have a similar musical style, mood, or "vibe".
      Also suggest 3 specific genres or sub-genres that describe this track.
      
      Return ONLY a JSON object with this structure:
      {
        "relatedArtists": ["Artist 1", "Artist 2", ...],
        "mainGenre": "The primary genre (e.g. Indie Pop)",
        "subGenre": "The specific subgenre or mood (e.g. Dream Pop / Summervibe)"
      }
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    // Extract JSON from response (handling potential markdown blocks)
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    
    return null;
  } catch (error) {
    console.error('AI Suggestions Error:', error);
    return null;
  }
}
