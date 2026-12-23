import express from "express";
import { userRouter } from "../modules/users/user.route.ts";
import { availabilityRouter } from "../modules/availability/availability.route.ts";
import { paymentRouter } from "../modules/payments/payment.route.ts";
import { donationRequestRouter } from "../modules/donation-requests/donation-request.route.ts";
import { statisticsRouter } from "../modules/statistics/statistics.route.ts";
import { dashboardRouter } from "../modules/dashboard/dashboard.route.ts";
import { chatbotRouter } from "../modules/chatbot/chatbot.route.ts";
import { contactRouter } from "../modules/contacts/contact.route.ts";

const router = express.Router();

router.use("/users", userRouter);
router.use("/payments", paymentRouter);
router.use("/availability", availabilityRouter);
router.use("/donation-requests", donationRequestRouter);
router.use("/statistics", statisticsRouter);
router.use("/dashboard", dashboardRouter);
router.use("/chatbot", chatbotRouter);
router.use("/contacts", contactRouter);

export default router;