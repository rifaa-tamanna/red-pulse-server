import { db } from "../../config/db.ts";
import type { IDonationRequest } from "./donation-request-model.ts";

export const donationRequestCollection =
  db.collection<IDonationRequest>("donationRequests");