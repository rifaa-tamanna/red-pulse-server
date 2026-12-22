import express from "express";
import { userRouter } from "../modules/users/user.route.ts";
import { availabilityRouter } from "../modules/availability/availability.route.ts";
import { paymentRouter } from "../modules/payments/payment.route.ts";

const router = express.Router();

router.use('/users', userRouter)
router.use('/payments', paymentRouter)
router.use('/availability', availabilityRouter)

export default router;

