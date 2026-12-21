import { z } from "zod";

export const createUserValidationSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),

  email: z
    .string()
    .min(1, "Email is required")
    .email("Please enter a valid email address"),

  image: z.string().optional(),

  phone: z
    .string()
    .regex(
      /^(?:\+?880|0)1[3-9]\d{8}$/,
      "Please enter a valid Bangladeshi phone number",
    ),

  bloodGroup: z.enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]),

  district: z.string().min(1, "District is required"),

  upazila: z.string().min(1, "Upazila is required"),
});
