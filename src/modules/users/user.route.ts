import { Router } from "express";
import {
  getAllUsers,
  getMyProfile,
  updateMyProfile,
  searchPublicDonors,
  changeUserStatus,
  changeUserRole,
} from "./user.controller.ts";
import { authMiddleware, requireRole } from "../../middlewares/auth.middleware.ts";

export const userRouter = Router();

// Public donor search
userRouter.get("/search", searchPublicDonors);

// Current logged-in user profile
userRouter.get("/me", authMiddleware, getMyProfile);
userRouter.patch("/me", authMiddleware, updateMyProfile);

// Admin user management
userRouter.get("/", authMiddleware, requireRole("admin"), getAllUsers);
userRouter.patch(
  "/:id/status",
  authMiddleware,
  requireRole("admin"),
  changeUserStatus,
);
userRouter.patch(
  "/:id/role",
  authMiddleware,
  requireRole("admin"),
  changeUserRole,
);