
import type { Request, Response } from "express";
import { z } from "zod";
import paymentService from "./payment.service.ts";

const initPaymentSchema = z.object({
  amount: z.coerce
    .number()
    .min(10, "Minimum funding amount is 10 BDT")
    .max(500000, "Maximum single funding amount is 500,000 BDT"),
});

const getClientUrl = () => {
  const raw = process.env.CLIENT_URL?.split(",")[0]?.trim().replace(/\/+$/, "");
  if (!raw) {
    throw new Error("CLIENT_URL environment variable is not configured.");
  }
  return raw;
};

// 1. Get payment history
const getAllPayments = async (req: Request, res: Response) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;

    const currentUser = req.currentUser;
    const sessionUser = req.authSession?.user;

    if (!currentUser || !sessionUser) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized! Please login first.",
      });
    }

    // Admin can see all payments.
    // Donor and volunteer can see only their own payments.
    const userId =
      currentUser.role === "admin"
        ? undefined
        : sessionUser.id;

    const result = await paymentService.loadSuccessfulPayments(
      page,
      limit,
      userId,
    );

    return res.status(200).json({
      success: true,
      message: "Payments fetched successfully",
      data: result,
    });
  } catch (error) {
    console.error("Get payments error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch funding records",
    });
  }
};

// 2. Initialize payment
const initPayment = async (req: Request, res: Response) => {
  try {
    const validation = initPaymentSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message:
          validation.error.issues[0]?.message || "Invalid amount",
      });
    }

    const sessionUser = req.authSession?.user;
    const currentUser = req.currentUser;

    if (!sessionUser || !currentUser) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized! Please login first.",
      });
    }

    const result = await paymentService.initSslCommerzPayment(
      {
        id: sessionUser.id,
        name: currentUser.name || sessionUser.name,
        email: sessionUser.email,
        phone: currentUser.phone,
        district: currentUser.district,
        upazila: currentUser.upazila,
        role: currentUser.role,
      },
      validation.data.amount,
    );

    return res.status(200).json({
      success: true,
      message: "Payment session initiated successfully",
      data: result,
    });
  } catch (error) {
    console.error("Init payment error:", error);

    return res.status(502).json({
      success: false,
      message: "Unable to initiate SSLCommerz payment.",
    });
  }
};

// 3. Successful payment callback
const handleSuccess = async (req: Request, res: Response) => {
  try {
    const payload = {
      ...req.query,
      ...req.body,
    } as {
      tran_id?: string;
      val_id?: string;
      bank_tran_id?: string;
    };

    const result = await paymentService.markPaymentSuccess(payload);

    const clientUrl = getClientUrl();

    return res.redirect(
      `${clientUrl}/funding?payment=${result.ok ? "success" : "failed"
      }&tranId=${encodeURIComponent(result.transactionId)}`,
    );
  } catch (error) {
    console.error("Payment success handler error:", error);

    return res.redirect(
      `${getClientUrl()}/funding?payment=failed`,
    );
  }
};

// 4. Failed payment callback
const handleFail = async (req: Request, res: Response) => {
  try {
    const tranId = (
      req.body?.tran_id || req.query?.tran_id
    ) as string | undefined;

    await paymentService.markPaymentFailedOrCancelled(
      tranId,
      "failed",
    );

    return res.redirect(
      `${getClientUrl()}/funding?payment=failed`,
    );
  } catch (error) {
    console.error("Payment failure callback error:", error);

    return res.redirect(
      `${getClientUrl()}/funding?payment=failed`,
    );
  }
};

// 5. Cancelled payment callback
const handleCancel = async (req: Request, res: Response) => {
  try {
    const tranId = (
      req.body?.tran_id || req.query?.tran_id
    ) as string | undefined;

    await paymentService.markPaymentFailedOrCancelled(
      tranId,
      "cancelled",
    );

    return res.redirect(
      `${getClientUrl()}/funding?payment=cancelled`,
    );
  } catch (error) {
    console.error("Payment cancellation callback error:", error);

    return res.redirect(
      `${getClientUrl()}/funding?payment=cancelled`,
    );
  }
};

// 6. SSLCommerz IPN callback
const handleIpn = async (req: Request, res: Response) => {
  try {
    const status = String(req.body?.status || "").toUpperCase();
    const tranId = req.body?.tran_id as string | undefined;

    if (!tranId) {
      return res.status(400).json({
        success: false,
        message: "Transaction ID is required.",
      });
    }

    if (status === "VALID" || status === "VALIDATED") {
      const result = await paymentService.markPaymentSuccess({
        tran_id: tranId,
        val_id: req.body?.val_id,
        bank_tran_id: req.body?.bank_tran_id,
      });

      if (!result.ok) {
        return res.status(400).json({
          success: false,
          message: "Payment validation failed.",
        });
      }
    } else if (status === "CANCELLED") {
      await paymentService.markPaymentFailedOrCancelled(
        tranId,
        "cancelled",
      );
    } else if (
      status === "FAILED" ||
      status === "EXPIRED"
    ) {
      await paymentService.markPaymentFailedOrCancelled(
        tranId,
        "failed",
      );
    }

    return res.status(200).json({
      success: true,
      received: true,
    });
  } catch (error) {
    console.error("SSLCommerz IPN error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to process payment notification.",
    });
  }
};

export default {
  getAllPayments,
  initPayment,
  handleSuccess,
  handleFail,
  handleCancel,
  handleIpn,
};
