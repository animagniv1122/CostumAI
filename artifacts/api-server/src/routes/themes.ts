import { Router } from "express";
import Groq from "groq-sdk";
import { randomUUID } from "crypto";

const router = Router();
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const themesStore: Record<string, Theme> = {};

interface Theme {
  id: string;
  name: string;
  description: string;
  backgroundCSS: string;
  primaryColor: string;
  inputBorderColor: string;
  inputGlowColor: string;
  userMessageColor: string;
  aiBubbleColor: string;
  textColor: string;
  decorations: string[];
  fontFamily?: string;
  pixelated: boolean;
  overlayCSS?: string;
  imageUrl?: string;
  imageKeyword?: string;
  createdAt: string;
}

const THEME_SYSTEM_PROMPT = `You are a UI theme generator for a chat application called CostumAI. 
The user will describe a theme and you must respond with ONLY a valid JSON object (no markdown, no explanation).

The JSON must match this exact structure:
{
  "id": "uuid-here",
  "name": "Theme Name",
  "description": "Short description",
  "backgroundCSS": "CSS background value, e.g. 'linear-gradient(135deg, #0a0f1e 0%, #0d2137 100%)' or animated gradient",
  "primaryColor": "#hexcolor or rgba() for main accent",
  "inputBorderColor": "#hexcolor for the text input border",
  "inputGlowColor": "rgba(r,g,b,0.6) for the glowing shadow of the input",
  "userMessageColor": "rgba(r,g,b,0.15) for user message bubble background",
  "aiBubbleColor": "rgba(r,g,b,0.1) for AI message bubble background",
  "textColor": "#hexcolor for main text",
  "decorations": ["array", "of", "unicode", "symbols", "related", "to", "theme"],
  "fontFamily": "optional CSS font-family or empty string",
  "pixelated": false,
  "overlayCSS": "optional extra CSS rules as a single string, or empty string",
  "imageKeyword": "A vivid descriptive prompt for AI image generation of the theme's world (e.g. 'underwater pirate ship ocean Bikini Bottom', 'Minecraft forest biome blocky landscape', 'cyberpunk neon city rain night', 'outer space galaxy nebula stars')",
  "createdAt": "ISO timestamp"
}

Guidelines:
- For pirate/One Piece themes: use ocean blues (#0a2540, #0e4d6e), gold accents (#D4A017), decorations like ["⚓","☠","🏴‍☠️","⚔","🌊","🗺","🔱"], imageKeyword: "ocean pirate ship dark"
- For Minecraft themes: use earthy greens/browns (#2d5a1b, #5c4033), pixelated feel, pixelated:true, decorations like ["⛏","🗡","🏹","🧱","💎","🌲","⚔"], imageKeyword: "minecraft forest landscape"
- For space themes: dark blues/purples, star decorations ["★","✦","⭐","🚀","🛸","🌌","✨"], imageKeyword: "galaxy nebula stars dark"
- For nature themes: imageKeyword: "forest mountains nature dark"
- For cyberpunk themes: imageKeyword: "cyberpunk neon city night"
- For fantasy themes: imageKeyword: "fantasy castle magic dark"
- Always make backgrounds dark and moody
- Make decorations thematic and fun (5-8 symbols)
- overlayCSS can include @keyframes animations or special effects
- For pixelated themes, use: "font-family: 'Courier New', monospace" and pixelated:true
- imageKeyword must be relevant, vivid, and in English`;

router.post("/theme/generate", async (req, res) => {
  try {
    const { description } = req.body;
    if (!description) {
      res.status(400).json({ error: "description is required" });
      return;
    }

    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: THEME_SYSTEM_PROMPT },
        { role: "user", content: `Generate a theme for: ${description}` }
      ],
      max_tokens: 1024,
      temperature: 0.8,
    });

    const raw = completion.choices[0]?.message?.content || "{}";
    
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      res.status(500).json({ error: "Failed to parse theme from AI response" });
      return;
    }

    const theme: Theme = JSON.parse(jsonMatch[0]);
    theme.id = randomUUID();
    theme.createdAt = new Date().toISOString();

    if (theme.imageKeyword) {
      const seed = Math.floor(Math.random() * 999999);
      const prompt = `${theme.imageKeyword.trim()}, cinematic, atmospheric, moody, wide establishing shot, beautiful lighting, high detail`;
      const encoded = encodeURIComponent(prompt);
      theme.imageUrl = `https://image.pollinations.ai/prompt/${encoded}?width=1920&height=1080&nologo=true&seed=${seed}`;
    }

    themesStore[theme.id] = theme;

    res.json(theme);
  } catch (err) {
    req.log.error({ err }, "Theme generation error");
    res.status(500).json({ error: "Failed to generate theme" });
  }
});

router.get("/themes", (_req, res) => {
  const themes = Object.values(themesStore).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  res.json(themes);
});

router.post("/themes", (req, res) => {
  const theme: Theme = req.body;
  if (!theme.id) {
    theme.id = randomUUID();
  }
  if (!theme.createdAt) {
    theme.createdAt = new Date().toISOString();
  }
  themesStore[theme.id] = theme;
  res.json(theme);
});

router.delete("/themes/:id", (req, res) => {
  const { id } = req.params;
  delete themesStore[id];
  res.json({ success: true });
});

export default router;
