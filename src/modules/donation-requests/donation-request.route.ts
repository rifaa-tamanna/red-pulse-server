import {
  Router,
  type Request,
  type Response,
  type NextFunction,
} from "express";
import { authMiddleware } from "../../middlewares/auth.middleware.ts";
import { userCollection } from "../users/user.collection.ts";
import donationRequestController from "./donation-request.controller.ts";

export const donationRequestRouter = Router();

const checkActiveUser = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const email = req.authSession?.user.email;

    const user = await userCollection.findOne({ email });

    if (!user || user.status === "blocked") {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to create a donation request.",
      });
    }

    next();
  } catch (error) {
    console.error("User status check error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to verify user status.",
    });
  }
};

donationRequestRouter.post(
  "/",
  authMiddleware,
  checkActiveUser,
  donationRequestController.createDonationRequest,
);
