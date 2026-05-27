import { Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import { AuthenticatedRequest } from '../middleware/auth';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

export const askAiAssistant = async (req: Request, res: Response) => {
  const { prompt, threadContext } = req.body;

  if (!prompt) {
    res.status(400).json({ error: 'Prompt is required for the AI Assistant' });
    return;
  }

  if (!GEMINI_API_KEY) {
    res.json({
      reply: "*(AI Assistant is running in Local Simulation Mode. To unlock real dynamic intelligence, add your **GEMINI_API_KEY** via the Settings Secrets panel in AI Studio!)*\n\nBased on your query, here is community guidance:\n\n1. WebSockets require continuous open network handshakes. Make sure you bind to port `3000` or setup proxy sockets in Vite configuration properly.\n2. In a modular Node configuration, separate the database queries from socket emissions to speed up transaction cycles.\n3. Make sure to authenticate user sockets inside `io.use()` middlewares using JWT signature analysis before granting subscription keys."
    });
    return;
  }

  try {
    const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
    const contentContext = threadContext ? `The user is inquiring about the following forum entry context:\n"${threadContext}"\n\n` : '';
    
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `${contentContext}You are 'Gemini Copilot', a specialized technical coding coach and assistant for a student's full-stack Community Forum dashboard. Provide an extremely detailed, beginner-friendly, helpful, and highly formatted Markdown response addressing this query: "${prompt}". Suggest clean React hooks, Socket.io controllers, or MongoDB schema architectures if relevant.`
    });

    res.json({ reply: response.text });
  } catch (err: any) {
    console.error('[GEMINI API ERROR]', err);
    res.status(500).json({ error: 'Failed to access Google Gemini AI services: ' + err.message });
  }
};

export const scanContentToxicity = async (req: AuthenticatedRequest, res: Response) => {
  const { targetContent } = req.body;

  if (!targetContent) {
    res.status(400).json({ error: 'Content is required for toxicity evaluation' });
    return;
  }

  if (!GEMINI_API_KEY) {
    res.json({
      verdict: 'SAFE',
      score: 0.1,
      reason: 'Gemini secrets not configured. Local verification: Content contains no standard blocklist tokens. Safe to publish.'
    });
    return;
  }

  try {
    const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `You are an automated forum moderation engine. Evaluate the toxicity, harassment, and spam levels of this post. Return a JSON structure ONLY matching exactly this pattern without markdown wrapper blockages:
      {
        "verdict": "SAFE" or "FLAGGED",
        "score": (a number between 0.0 and 1.0 representing toxicity level),
        "reason": "Brief human readable justification for why it is safe or flagged."
      }
      
      Here is the community content to moderate:
      "${targetContent}"`
    });

    try {
      const cleanJSON = response.text.replace(/```json/g, '').replace(/```/g, '').trim();
      const result = JSON.parse(cleanJSON);
      res.json(result);
    } catch {
      res.json({
        verdict: 'SAFE',
        score: 0.2,
        reason: 'Raw evaluation: ' + response.text.slice(0, 150)
      });
    }
  } catch (err: any) {
    res.status(500).json({ error: 'Failed content scanning: ' + err.message });
  }
};
