import express from "express";
import { userRouter } from "../modules/users/user.route.ts";
import { availabilityRouter } from "../modules/availability/availability.route.ts";

const router = express.Router();

router.use('/users', userRouter)
router.use('/availability', availabilityRouter)

export default router;

