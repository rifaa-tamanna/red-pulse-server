import { Router } from "express";
import {
  authMiddleware,
  requireActiveUser,
  requireRole,
} from "../../middlewares/auth.middleware.ts";
import donationRequestController from "./donation-request.controller.ts";

export const donationRequestRouter = Router();

// Public featured (latest 6 pending) donation requests
donationRequestRouter.get(
  "/featured",
  donationRequestController.getFeaturedRequests,
);

// Public pending donation requests
donationRequestRouter.get(
  "/public",
  donationRequestController.getPublicPendingRequests,
);

// Current user's donation requests
donationRequestRouter.get(
  "/my-requests",
  authMiddleware,
  donationRequestController.getMyDonationRequests,
);

// Admin & Volunteer: all donation requests
donationRequestRouter.get(
  "/",
  authMiddleware,
  requireRole("admin", "volunteer"),
  donationRequestController.getAllDonationRequests,
);

// Single donation request details (private)
donationRequestRouter.get(
  "/:id",
  authMiddleware,
  donationRequestController.getDonationRequestById,
);

// Create donation request (active users only)
donationRequestRouter.post(
  "/",
  authMiddleware,
  requireActiveUser,
  donationRequestController.createDonationRequest,
);

// Edit donation request (admin or owner; volunteer blocked)
donationRequestRouter.patch(
  "/:id",
  authMiddleware,
  requireActiveUser,
  requireRole("donor", "admin"),
  donationRequestController.updateDonationRequest,
);

// Update donation status (admin, volunteer, or owner when inprogress -> done/canceled)
donationRequestRouter.patch(
  "/:id/status",
  authMiddleware,
  requireActiveUser,
  donationRequestController.updateDonationStatus,
);

// Confirm donation (pending -> inprogress)
donationRequestRouter.post(
  "/:id/donate",
  authMiddleware,
  requireActiveUser,
  donationRequestController.confirmDonate,
);

// Delete donation request (admin or owner; volunteer blocked)
donationRequestRouter.delete(
  "/:id",
  authMiddleware,
  requireActiveUser,
  requireRole("donor", "admin"),
  donationRequestController.deleteDonationRequest,
);