import { Router } from "express";
import {
  authMiddleware,
  requireActiveUser,
} from "../../middlewares/auth.middleware.ts";
import paymentController from "./payment.controller.ts";

export const paymentRouter = Router();

// Protected funding history & payment initiation
paymentRouter.get("/", authMiddleware, paymentController.getAllPayments);
paymentRouter.post(
  "/init",
  authMiddleware,
  requireActiveUser,
  paymentController.initPayment,
);

// SSLCommerz callbacks (POST and GET)
paymentRouter.post("/success", paymentController.handleSuccess);
paymentRouter.get("/success", paymentController.handleSuccess);
paymentRouter.post("/fail", paymentController.handleFail);
paymentRouter.get("/fail", paymentController.handleFail);
paymentRouter.post("/cancel", paymentController.handleCancel);
paymentRouter.get("/cancel", paymentController.handleCancel);
paymentRouter.post("/ipn", paymentController.handleIpn);