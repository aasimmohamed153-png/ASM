import { Router, type IRouter } from "express";
import healthRouter from "./health";

const router: IRouter = Router();

router.use(healthRouter);

// Aasim Store AI Chat API
router.post("/chat", async (req, res) => {
  try {
    const message = req.body?.message;

    if (typeof message !== "string" || !message.trim()) {
      res.status(400).json({ error: "Message is required" });
      return;
    }

    const webhookUrl = process.env.N8N_WEBHOOK_URL;

    if (!webhookUrl) {
      res.status(500).json({ error: "AI service is not configured" });
      return;
    }

    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ message }),
    });

    if (!response.ok) {
      res.status(502).json({ error: "AI service failed" });
      return;
    }

    const data = await response.json() as { reply?: string };

    res.json({
      reply: data.reply ?? "Sorry, please try again.",
    });
  } catch (error) {
    console.error("AI Chat Error:", error);
    res.status(500).json({ error: "Something went wrong" });
  }
});

export default router;
