import type { Request, Response } from "express";
import { ObjectId } from "mongodb";
import donationRequestService from "./donation-request.service.ts";
import {
  createDonationRequestSchema,
  updateDonationRequestSchema,
  updateDonationStatusSchema,
} from "./donation-request.validation.ts";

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
        name: req.currentUser?.name || sessionUser.name,
        email: sessionUser.email,
      },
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

const getFeaturedRequests = async (_req: Request, res: Response) => {
  try {
    const result = await donationRequestService.loadPublicPendingRequests({
      page: 1,
      limit: 6,
    });

    return res.status(200).json({
      success: true,
      message: "Featured donation requests fetched successfully",
      data: result.items,
    });
  } catch (error) {
    console.error("Get featured donation requests error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch featured donation requests",
    });
  }
};

const getPublicPendingRequests = async (req: Request, res: Response) => {
  try {
    const result = await donationRequestService.loadPublicPendingRequests({
      bloodGroup: req.query.bloodGroup ? String(req.query.bloodGroup) : undefined,
      district: req.query.district ? String(req.query.district) : undefined,
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 9,
    });

    return res.status(200).json({
      success: true,
      message: "Pending donation requests fetched successfully",
      data: result,
    });
  } catch (error) {
    console.error("Get public pending requests error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch pending donation requests",
    });
  }
};

const getMyDonationRequests = async (req: Request, res: Response) => {
  try {
    const sessionUser = req.authSession?.user;
    if (!sessionUser) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized! Please login first.",
      });
    }

    const result = await donationRequestService.loadMyDonationRequests(
      { id: sessionUser.id, email: sessionUser.email },
      {
        status: req.query.status ? String(req.query.status) : undefined,
        page: Number(req.query.page) || 1,
        limit: Number(req.query.limit) || 10,
      },
    );

    return res.status(200).json({
      success: true,
      message: "Your donation requests fetched successfully",
      data: result,
    });
  } catch (error) {
    console.error("Get my donation requests error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch your donation requests",
    });
  }
};

const getAllDonationRequests = async (req: Request, res: Response) => {
  try {
    const result = await donationRequestService.loadAllDonationRequests({
      status: req.query.status ? String(req.query.status) : undefined,
      bloodGroup: req.query.bloodGroup ? String(req.query.bloodGroup) : undefined,
      search: req.query.search ? String(req.query.search) : undefined,
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 10,
    });

    return res.status(200).json({
      success: true,
      message: "All donation requests fetched successfully",
      data: result,
    });
  } catch (error) {
    console.error("Get all donation requests error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch donation requests",
    });
  }
};

const getDonationRequestById = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid donation request ID",
      });
    }

    const request = await donationRequestService.loadDonationRequestById(id);
    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Donation request not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Donation request fetched successfully",
      data: request,
    });
  } catch (error) {
    console.error("Get donation request by ID error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch donation request details",
    });
  }
};

const updateDonationRequest = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid donation request ID",
      });
    }

    const existing = await donationRequestService.loadDonationRequestById(id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Donation request not found",
      });
    }

    const user = req.currentUser;
    const sessionUser = req.authSession?.user;

    if (!user || !sessionUser) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    if (user.role === "volunteer") {
      return res.status(403).json({
        success: false,
        message: "Volunteers can only update donation status.",
      });
    }

    const isOwner =
      existing.requesterId === sessionUser.id ||
      existing.requesterEmail === sessionUser.email;

    if (user.role !== "admin" && !isOwner) {
      return res.status(403).json({
        success: false,
        message: "You can only edit your own donation requests.",
      });
    }

    const validation = updateDonationRequestSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid update data",
        errors: validation.error.flatten().fieldErrors,
      });
    }

    const updated = await donationRequestService.updateDonationRequest(
      id,
      validation.data,
    );

    return res.status(200).json({
      success: true,
      message: "Donation request updated successfully",
      data: updated,
    });
  } catch (error) {
    console.error("Update donation request error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update donation request",
    });
  }
};

const updateDonationStatus = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid donation request ID",
      });
    }

    const validation = updateDonationStatusSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid donation status",
        errors: validation.error.flatten().fieldErrors,
      });
    }

    const existing = await donationRequestService.loadDonationRequestById(id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Donation request not found",
      });
    }

    const user = req.currentUser;
    const sessionUser = req.authSession?.user;
    if (!user || !sessionUser) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    const isStaff = user.role === "admin" || user.role === "volunteer";
    const isOwner =
      existing.requesterId === sessionUser.id ||
      existing.requesterEmail === sessionUser.email;

    if (!isStaff) {
      if (!isOwner) {
        return res.status(403).json({
          success: false,
          message: "You cannot update this donation request.",
        });
      }
      if (existing.status !== "inprogress") {
        return res.status(400).json({
          success: false,
          message:
            "Donors can only change status while the request is in progress.",
        });
      }
      if (
        validation.data.status !== "done" &&
        validation.data.status !== "canceled"
      ) {
        return res.status(400).json({
          success: false,
          message: "Donors can only mark an in-progress request done or canceled.",
        });
      }
    }

    const updated = await donationRequestService.updateDonationStatus(
      id,
      validation.data.status,
    );

    return res.status(200).json({
      success: true,
      message: `Donation status updated to ${validation.data.status}`,
      data: updated,
    });
  } catch (error) {
    console.error("Update donation status error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update donation status",
    });
  }
};

const confirmDonate = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid donation request ID",
      });
    }

    const existing = await donationRequestService.loadDonationRequestById(id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Donation request not found",
      });
    }

    if (existing.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: `This request is already "${existing.status}" and cannot be claimed.`,
      });
    }

    const sessionUser = req.authSession?.user;
    if (!sessionUser) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    const updated = await donationRequestService.confirmDonate(id, {
      name: req.currentUser?.name || sessionUser.name,
      email: sessionUser.email,
    });

    if (!updated) {
      return res.status(409).json({
        success: false,
        message: "This donation request was already claimed by another donor.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Thank you! You have confirmed to donate blood for this request.",
      data: updated,
    });
  } catch (error) {
    console.error("Confirm donate error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to confirm donation",
    });
  }
};

const deleteDonationRequest = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid donation request ID",
      });
    }

    const existing = await donationRequestService.loadDonationRequestById(id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Donation request not found",
      });
    }

    const user = req.currentUser;
    const sessionUser = req.authSession?.user;
    if (!user || !sessionUser) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    if (user.role === "volunteer") {
      return res.status(403).json({
        success: false,
        message: "Volunteers are not allowed to delete donation requests.",
      });
    }

    const isOwner =
      existing.requesterId === sessionUser.id ||
      existing.requesterEmail === sessionUser.email;

    if (user.role !== "admin" && !isOwner) {
      return res.status(403).json({
        success: false,
        message: "You can only delete your own donation requests.",
      });
    }

    await donationRequestService.deleteDonationRequest(id);

    return res.status(200).json({
      success: true,
      message: "Donation request deleted successfully",
    });
  } catch (error) {
    console.error("Delete donation request error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete donation request",
    });
  }
};

export default {
  createDonationRequest,
  getFeaturedRequests,
  getPublicPendingRequests,
  getMyDonationRequests,
  getAllDonationRequests,
  getDonationRequestById,
  updateDonationRequest,
  updateDonationStatus,
  confirmDonate,
  deleteDonationRequest,
};