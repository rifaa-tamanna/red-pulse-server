import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { db } from "../../config/db.ts";

export const contactRouter = Router();

const contactSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().email("Please enter a valid email address"),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  subject: z.string().trim().min(3, "Subject is required").max(150),
  message: z
    .string()
    .trim()
    .min(10, "Message must be at least 10 characters")
    .max(2000),
});

contactRouter.post("/", async (req: Request, res: Response) => {
  try {
    const validation = contactSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: validation.error.issues[0]?.message || "Invalid contact data",
      });
    }

    const result = await db.collection("contacts").insertOne({
      ...validation.data,
      createdAt: new Date(),
    });

    return res.status(201).json({
      success: true,
      message: "Thank you for contacting RedPulse. We will respond soon!",
      data: { _id: result.insertedId },
    });
  } catch (error) {
    console.error("Contact submission error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to submit your message.",
    });
  }
});