import type { Request, Response } from "express";
import { z } from "zod";
import userService from "./user.service.ts";

// Profile validation
const profileSchema = z
  .object({
    name: z.string().trim().min(2).optional(),
    image: z.union([z.url(), z.literal("")]).optional(),
    phone: z
      .string()
      .trim()
      .regex(/^(?:\+?880|0)1[3-9]\d{8}$/)
      .optional(),
    bloodGroup: z
      .enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"])
      .optional(),
    district: z.string().trim().optional(),
    upazila: z.string().trim().optional(),
  })
  .strict();

const statusSchema = z.object({
  status: z.enum(["active", "blocked"]),
});

const roleSchema = z.object({
  role: z.enum(["donor", "volunteer", "admin"]),
});

// Get all users (Admin)
export const getAllUsers = async (req: Request, res: Response) => {
  try {
    const statusParam = String(req.query.status || "all");
    const status =
      statusParam === "active" || statusParam === "blocked"
        ? statusParam
        : "all";
    const search = req.query.search ? String(req.query.search) : undefined;
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;

    const result = await userService.loadAllUsers({
      status,
      search,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      message: "All users fetched successfully",
      data: result,
    });
  } catch (error) {
    console.error("Get all users error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch users",
    });
  }
};

// Public donor search
export const searchPublicDonors = async (req: Request, res: Response) => {
  try {
    const bloodGroup = req.query.bloodGroup
      ? String(req.query.bloodGroup)
      : undefined;
    const district = req.query.district
      ? String(req.query.district)
      : undefined;
    const upazila = req.query.upazila ? String(req.query.upazila) : undefined;

    const donors = await userService.searchDonors({
      bloodGroup,
      district,
      upazila,
    });

    return res.status(200).json({
      success: true,
      message: "Donors fetched successfully",
      data: donors,
    });
  } catch (error) {
    console.error("Search donors error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to search donors",
    });
  }
};

// Get logged-in user's profile
export const getMyProfile = async (req: Request, res: Response) => {
  try {
    const email = req.authSession?.user.email;

    if (!email) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const user = await userService.loadUserByEmail(email);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User profile not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile fetched successfully",
      data: user,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch profile",
    });
  }
};

// Update logged-in user's profile
export const updateMyProfile = async (req: Request, res: Response) => {
  try {
    const email = req.authSession?.user.email;

    if (!email) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const validation = profileSchema.safeParse(req.body);

    if (!validation.success || Object.keys(req.body).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid profile data",
        errors: validation.success ? undefined : validation.error.issues,
      });
    }

    const updatedUser = await userService.updateUserProfile(
      email,
      validation.data,
    );

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: "User profile not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      data: updatedUser,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update profile",
    });
  }
};

// Update user status (Admin)
export const changeUserStatus = async (req: Request, res: Response) => {
  try {
    const targetId = String(req.params.id);
    const validation = statusSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid status value",
        errors: validation.error.issues,
      });
    }

    if (
      req.currentUser &&
      req.currentUser._id.toString() === targetId &&
      validation.data.status === "blocked"
    ) {
      return res.status(400).json({
        success: false,
        message: "You cannot block your own admin account.",
      });
    }

    const updated = await userService.updateUserStatus(
      targetId,
      validation.data.status,
    );

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: `User ${validation.data.status === "blocked" ? "blocked" : "unblocked"} successfully`,
      data: updated,
    });
  } catch (error) {
    console.error("Update user status error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update user status",
    });
  }
};

// Update user role (Admin)
export const changeUserRole = async (req: Request, res: Response) => {
  try {
    const targetId = String(req.params.id);
    const validation = roleSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid role value",
        errors: validation.error.issues,
      });
    }

    if (
      req.currentUser &&
      req.currentUser._id.toString() === targetId &&
      validation.data.role !== "admin"
    ) {
      return res.status(400).json({
        success: false,
        message: "You cannot remove your own admin role.",
      });
    }

    const updated = await userService.updateUserRole(
      targetId,
      validation.data.role,
    );

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: `User role updated to ${validation.data.role} successfully`,
      data: updated,
    });
  } catch (error) {
    console.error("Update user role error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update user role",
    });
  }
};