
import crypto from "node:crypto";
import { paymentCollection } from "./payment.collection.ts";
import type { IUser } from "../users/user.model.ts";

const getSslBaseUrl = () =>
  process.env.SSLCOMMERZ_IS_LIVE === "true"
    ? "https://securepay.sslcommerz.com"
    : "https://sandbox.sslcommerz.com";

const getSslCredentials = () => {
  const storeId = process.env.SSLCOMMERZ_STORE_ID;
  const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD;

  if (!storeId || !storePassword) {
    throw new Error("SSLCommerz credentials are not configured.");
  }

  return { storeId, storePassword };
};

// 1. Load successful payments with optional user filtering
const loadSuccessfulPayments = async (
  page = 1,
  limit = 10,
  userId?: string,
) => {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));
  const skip = (safePage - 1) * safeLimit;

  const filter = {
    status: "success" as const,
    ...(userId ? { userId } : {}),
  };

  const [items, total, agg] = await Promise.all([
    paymentCollection
      .find(filter, {
        projection: {
          userName: 1,
          amount: 1,
          currency: 1,
          transactionId: 1,
          status: 1,
          fundingDate: 1,
          createdAt: 1,
        },
      })
      .sort({ fundingDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .toArray(),

    paymentCollection.countDocuments(filter),

    paymentCollection
      .aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,
            totalAmount: { $sum: "$amount" },
          },
        },
      ])
      .toArray(),
  ]);

  return {
    items,
    total,
    totalFunding: Number(agg[0]?.totalAmount ?? 0),
    page: safePage,
    limit: safeLimit,
    totalPages: Math.max(1, Math.ceil(total / safeLimit)),
  };
};

// 2. Initialize SSLCommerz payment
const initSslCommerzPayment = async (
  user: {
    id: string;
    name: string;
    email: string;
    phone?: string;
    district?: string;
    upazila?: string;
  } & Partial<Pick<IUser, "role">>,
  amount: number,
) => {
  const { storeId, storePassword } = getSslCredentials();

  const transactionId = `RP_${Date.now()}_${crypto
    .randomBytes(4)
    .toString("hex")
    .toUpperCase()}`;

  const now = new Date();

  await paymentCollection.insertOne({
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    amount,
    currency: "BDT",
    transactionId,
    paymentGateway: "sslcommerz",
    status: "pending",
    createdAt: now,
    updatedAt: now,
  });

  const serverUrl = process.env.SERVER_URL?.trim().replace(/\/+$/, "");
  if (!serverUrl) {
    throw new Error("SERVER_URL environment variable is not configured.");
  }

  const body = new URLSearchParams({
    store_id: storeId,
    store_passwd: storePassword,
    total_amount: String(amount),
    currency: "BDT",
    tran_id: transactionId,

    success_url: `${serverUrl}/api/v1/payments/success`,
    fail_url: `${serverUrl}/api/v1/payments/fail`,
    cancel_url: `${serverUrl}/api/v1/payments/cancel`,
    ipn_url: `${serverUrl}/api/v1/payments/ipn`,

    shipping_method: "NO",
    product_name: "RedPulse Community Blood Fund",
    product_category: "Charity",
    product_profile: "non-physical-goods",

    cus_name: user.name,
    cus_email: user.email,
    cus_add1: user.upazila || "Dhaka",
    cus_add2: user.district || "Dhaka",
    cus_city: user.district || "Dhaka",
    cus_state: user.district || "Dhaka",
    cus_postcode: "1000",
    cus_country: "Bangladesh",
    cus_phone: user.phone || "01700000000",
  });

  try {
    const response = await fetch(
      `${getSslBaseUrl()}/gwprocess/v4/api.php`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: body.toString(),
      },
    );

    const data = (await response.json()) as {
      status?: string;
      GatewayPageURL?: string;
      failedreason?: string;
    };

    if (!response.ok || !data.GatewayPageURL) {
      throw new Error(
        data.failedreason || "Failed to initialize SSLCommerz payment.",
      );
    }

    return {
      gatewayUrl: data.GatewayPageURL,
      transactionId,
    };
  } catch (error) {
    await paymentCollection.updateOne(
      { transactionId, status: "pending" },
      {
        $set: {
          status: "failed",
          updatedAt: new Date(),
        },
      },
    );

    throw error;
  }
};

// 3. Validate and mark payment as successful
const markPaymentSuccess = async (payload: {
  tran_id?: string;
  val_id?: string;
  bank_tran_id?: string;
}) => {
  const transactionId = payload.tran_id;
  const validationId = payload.val_id;

  if (!transactionId || !validationId) {
    return { ok: false, transactionId: transactionId || "" };
  }

  const payment = await paymentCollection.findOne({
    transactionId,
  });

  if (!payment) {
    return { ok: false, transactionId };
  }

  // Repeated callbacks must not process an already successful payment again.
  if (payment.status === "success") {
    return { ok: true, transactionId };
  }

  if (payment.status !== "pending") {
    return { ok: false, transactionId };
  }

  const { storeId, storePassword } = getSslCredentials();

  const validationUrl = new URL(
    `${getSslBaseUrl()}/validator/api/validationserverAPI.php`,
  );

  validationUrl.searchParams.set("val_id", validationId);
  validationUrl.searchParams.set("store_id", storeId);
  validationUrl.searchParams.set("store_passwd", storePassword);
  validationUrl.searchParams.set("format", "json");

  try {
    const response = await fetch(validationUrl);

    if (!response.ok) {
      throw new Error("SSLCommerz validation request failed.");
    }

    const validation = (await response.json()) as {
      status?: string;
      tran_id?: string;
      val_id?: string;
      amount?: string;
      currency?: string;
      currency_type?: string;
      bank_tran_id?: string;
    };

    const validStatus =
      validation.status === "VALID" ||
      validation.status === "VALIDATED";

    const validTransaction =
      validation.tran_id === transactionId;

    const validAmount =
      Number.isFinite(Number(validation.amount)) &&
      Math.round(Number(validation.amount) * 100) ===
      Math.round(payment.amount * 100);

    const validCurrency =
      validation.currency === "BDT" &&
      validation.currency_type === "BDT" &&
      payment.currency === "BDT";

    const validValidationId =
      validation.val_id === validationId;

    if (
      !validStatus ||
      !validTransaction ||
      !validAmount ||
      !validCurrency ||
      !validValidationId
    ) {
      return { ok: false, transactionId };
    }

    // Only a pending payment can transition to success.
    const updateResult = await paymentCollection.updateOne(
      {
        transactionId,
        status: "pending",
        amount: payment.amount,
        currency: "BDT",
      },
      {
        $set: {
          status: "success",
          gatewayTransactionId:
            validation.bank_tran_id || payload.bank_tran_id || validationId,
          fundingDate: new Date(),
          updatedAt: new Date(),
        },
      },
    );

    if (updateResult.modifiedCount === 1) {
      return { ok: true, transactionId };
    }

    // Handle a repeated callback safely if another request completed it.
    const latestPayment = await paymentCollection.findOne({
      transactionId,
    });

    return {
      ok: latestPayment?.status === "success",
      transactionId,
    };
  } catch (error) {
    console.error("SSLCommerz validation error:", error);
    return { ok: false, transactionId };
  }
};

// 4. Mark payment as failed or cancelled
const markPaymentFailedOrCancelled = async (
  transactionId: string | undefined,
  status: "failed" | "cancelled",
) => {
  if (!transactionId) return;

  await paymentCollection.updateOne(
    {
      transactionId,
      status: "pending",
    },
    {
      $set: {
        status,
        updatedAt: new Date(),
      },
    },
  );
};

export default {
  loadSuccessfulPayments,
  initSslCommerzPayment,
  markPaymentSuccess,
  markPaymentFailedOrCancelled,
};
