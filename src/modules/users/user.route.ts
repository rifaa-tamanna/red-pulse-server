// import { Router } from "express";
// import { getAllUsers } from "./user.controller.ts";

// export const userRouter = Router();

// userRouter.get("/", getAllUsers);



import { Router } from "express";
import {
  getAllUsers,
  getMyProfile,
  updateMyProfile,
} from "./user.controller.ts";
import { authMiddleware } from "../../middlewares/auth.middleware.ts";

export const userRouter = Router();

userRouter.get("/", getAllUsers);

userRouter.get("/me", authMiddleware, getMyProfile);
userRouter.patch("/me", authMiddleware, updateMyProfile);
