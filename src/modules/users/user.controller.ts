// import type { Request, Response } from "express";
// import userService from "./user.service.ts";

// // Get all users
// export const getAllUsers = async (req: Request, res: Response) => {
//   const users = await userService.loadAllUsers();
//   res.status(200).json({
//     success: true,
//     message: "All users fetched successfully",
//     data: users,
//   });
// };

// // Get single user
// export const getSingleUser = (req: Request, res: Response) => {
//   const { id } = req.params;

//   res.status(200).json({
//     success: true,
//     message: "User fetched successfully",
//     data: {
//       id,
//     },
//   });
// };

// // Update user
// export const updateUser = (req: Request, res: Response) => {
//   const { id } = req.params;

//   res.status(200).json({
//     success: true,
//     message: "User updated successfully",
//     data: {
//       id,
//     },
//   });
// };

// // Delete user
// export const deleteUser = (req: Request, res: Response) => {
//   const { id } = req.params;

//   res.status(200).json({
//     success: true,
//     message: "User deleted successfully",
//   });
// };

import type { Request, Response } from "express";
import { z } from "zod";
import userService from "./user.service.ts";

// Profile validation
const profileSchema = z
  .object({
    name: z.string().min(2).optional(),
    image: z.url().optional(),
    phone: z
      .string()
      .regex(/^(?:\+?880|0)1[3-9]\d{8}$/)
      .optional(),
    bloodGroup: z
      .enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"])
      .optional(),
    district: z.string().optional(),
    upazila: z.string().optional(),
  })
  .strict();

// Get all users
export const getAllUsers = async (req: Request, res: Response) => {
  try {
    const users = await userService.loadAllUsers();

    return res.status(200).json({
      success: true,
      message: "All users fetched successfully",
      data: users,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch users",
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
