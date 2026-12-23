import { z } from "zod";

export const createDonationRequestSchema = z.object({
  recipientName: z.string().trim().min(1, "Recipient name is required"),
  recipientDistrict: z.string().trim().min(1, "District is required"),
  recipientUpazila: z.string().trim().min(1, "Upazila is required"),
  hospitalName: z.string().trim().min(1, "Hospital name is required"),
  fullAddress: z.string().trim().min(1, "Full address is required"),
  bloodGroup: z.enum([
    "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-",
  ]),
  donationDate: z.string().trim().min(1, "Donation date is required"),
  donationTime: z.string().trim().min(1, "Donation time is required"),
  requestMessage: z.string().trim().min(1, "Request message is required"),
});

export const updateDonationRequestSchema = createDonationRequestSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });

export const updateDonationStatusSchema = z.object({
  status: z.enum(["pending", "inprogress", "done", "canceled"]),
});

export type CreateDonationRequestInput = z.infer<
  typeof createDonationRequestSchema
>;
export type UpdateDonationRequestInput = z.infer<
  typeof updateDonationRequestSchema
>;