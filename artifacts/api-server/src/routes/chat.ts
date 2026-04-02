import { Router } from "express";
import Groq from "groq-sdk";

const router = Router();
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

router.post("/chat", async (req, res) => {
  try {
    const { messages, model = "llama-3.3-70b-versatile" } = req.body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({ error: "messages array is required" });
      return;
    }

    const completion = await groq.chat.completions.create({
      model,
      messages,
      max_tokens: 2048,
    });

    const responseMessage = completion.choices[0]?.message;
    if (!responseMessage) {
      res.status(500).json({ error: "No response from AI" });
      return;
    }

    res.json({
      message: {
        role: responseMessage.role,
        content: responseMessage.content || "",
      },
      model: completion.model,
    });
  } catch (err) {
    req.log.error({ err }, "Chat error");
    res.status(500).json({ error: "Failed to get AI response" });
  }
});

export default router;
