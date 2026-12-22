
export type PaymentStatus =
  | "pending"
  | "success"
  | "failed"
  | "cancelled";

export interface IPayment {
  userId: string;
  userName: string;
  userEmail: string;

  amount: number;
  currency: "BDT";

  transactionId: string;
  gatewayTransactionId?: string;

  paymentGateway: "sslcommerz";
  status: PaymentStatus;

  fundingDate?: Date;

  createdAt: Date;
  updatedAt: Date;
}
