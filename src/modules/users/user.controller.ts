import type { Request, Response } from "express";
import userService from "./user.service.ts";

// Get all users
export const getAllUsers = async(req: Request, res: Response) => {
  const users = await userService.loadAllUsers()
  res.send({data: users}).json({
    success: true,
    message: "All users fetched successfully Rifa Tamanna",
    data: [],
  });
};

// Get single user
export const getSingleUser = (req: Request, res: Response) => {
  const { id } = req.params;

  res.status(200).json({
    success: true,
    message: "User fetched successfully",
    data: {
      id,
    },
  });
};

// Update user
export const updateUser = (req: Request, res: Response) => {
  const { id } = req.params;

  res.status(200).json({
    success: true,
    message: "User updated successfully",
    data: {
      id,
    },
  });
};

// Delete user
export const deleteUser = (req: Request, res: Response) => {
  const { id } = req.params;

  res.status(200).json({
    success: true,
    message: "User deleted successfully",
  });
};
