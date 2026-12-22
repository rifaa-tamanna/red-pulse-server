import { db } from "../../config/db.ts";
import type { IPayment } from "./payment.model.ts";

export const paymentCollection = db.collection<IPayment>("payments");