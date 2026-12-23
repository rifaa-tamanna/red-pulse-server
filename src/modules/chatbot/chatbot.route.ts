import { Router, type Request, type Response } from "express";
import { z } from "zod";

export const chatbotRouter = Router();

const chatbotSchema = z.object({
  message: z.string().trim().min(2, "Please enter a question").max(1000),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(2000),
      }),
    )
    .max(10)
    .optional()
    .default([]),
});

const SYSTEM_INSTRUCTION = `You are RedPulse AI, a helpful and easy-to-understand blood donation assistant for RedPulse.
Answer questions about:
- Blood donor eligibility (age, weight, health, waiting periods)
- Preparation before donating (hydration, meals, rest)
- The donation process
- Aftercare and recovery
- Blood group compatibility basics
- Using RedPulse features (registering, searching donors, creating/responding to blood requests, funding)

Safety rules:
- Keep answers concise, friendly, and clear (bullet points where helpful).
- Never diagnose conditions or provide personalized medical clearance.
- Always remind users to consult a qualified healthcare professional for personal medical advice.`;

chatbotRouter.post("/ask", async (req: Request, res: Response) => {
  try {
    const validation = chatbotSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: validation.error.issues[0]?.message || "Invalid question",
      });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(503).json({
        success: false,
        message:
          "AI chatbot is not configured yet. Please add GEMINI_API_KEY on the server.",
      });
    }

    const contents = [
      ...validation.data.history.map((item) => ({
        role: item.role === "assistant" ? "model" : "user",
        parts: [{ text: item.content }],
      })),
      {
        role: "user",
        parts: [{ text: validation.data.message }],
      },
    ];

    const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: SYSTEM_INSTRUCTION }],
          },
          contents,
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 500,
          },
        }),
      },
    );

    const data = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
      error?: { message?: string };
    };

    if (!response.ok) {
      throw new Error(data.error?.message || "Gemini API request failed");
    }

    const reply = data.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || "")
      .join("")
      .trim();

    if (!reply) {
      return res.status(502).json({
        success: false,
        message: "Unable to generate a response right now.",
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        reply,
        disclaimer:
          "For personal medical advice or eligibility decisions, please consult a qualified healthcare professional.",
      },
    });
  } catch (error) {
    console.error("Chatbot error:", error);
    return res.status(502).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to reach AI blood donation assistant.",
    });
  }
});