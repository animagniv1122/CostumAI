import { Router } from "express";

const router = Router();

const IMAGE_NEGATIVE = "blurry, low quality, deformed, text, watermark, ugly";

router.post("/image/generate", async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt || typeof prompt !== "string") {
      res.status(400).json({ error: "prompt is required" });
      return;
    }

    const seed = Math.floor(Math.random() * 999999);
    const enhanced = `${prompt.trim()}, highly detailed, beautiful, cinematic, stunning, 4k`;
    const encoded = encodeURIComponent(enhanced);
    const imageUrl = `https://image.pollinations.ai/prompt/${encoded}?width=1024&height=768&nologo=true&seed=${seed}&negative=${encodeURIComponent(IMAGE_NEGATIVE)}`;

    res.json({ imageUrl, prompt });
  } catch (err) {
    req.log.error({ err }, "Image generation error");
    res.status(500).json({ error: "Failed to generate image" });
  }
});

export default router;
