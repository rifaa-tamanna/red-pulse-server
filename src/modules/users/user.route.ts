import { Router } from "express";
import { getAllUsers } from "./user.controller.ts";

export const userRouter = Router();

userRouter.get("/", getAllUsers);
