import type { Request, Response } from "express";
import paymentService from "./payment.service.ts";

const getAllPayments = async (req: Request, res: Response) => {
  const payments = await paymentService.loadAllPayments();

  res.status(200).json({
    success: true,
    message: "All payments fetched successfully",
    data: payments,
  });
};

export default {
  getAllPayments,
};