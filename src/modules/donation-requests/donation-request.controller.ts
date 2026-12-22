import type { Request, Response } from "express";
import donationRequestService from "./donation-request.service.ts";
import { createDonationRequestSchema } from "./donation-request.validation.ts";

const createDonationRequest = async (req: Request, res: Response) => {
  try {
    const validation = createDonationRequestSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid donation request data",
        errors: validation.error.flatten().fieldErrors,
      });
    }

    const sessionUser = req.authSession?.user;

    if (!sessionUser) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized! Please login first.",
      });
    }

    const result = await donationRequestService.createDonationRequest(
      validation.data,
      {
        id: sessionUser.id,
        name: sessionUser.name,
        email: sessionUser.email,
      }
    );

    return res.status(201).json({
      success: true,
      message: "Donation request created successfully",
      data: result,
    });
  } catch (error) {
    console.error("Create donation request error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create donation request",
    });
  }
};

export default {
  createDonationRequest,
};