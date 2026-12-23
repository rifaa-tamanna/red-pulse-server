import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { bearer, jwt } from "better-auth/plugins";
import { client, db } from "./db.ts";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const matches = (isValid: (value: string) => boolean, message: string) => ({
  "~standard": {
    version: 1 as const,
    vendor: "redpulse",
    validate: (value: unknown) =>
      typeof value === "string" && isValid(value)
        ? { value }
        : { issues: [{ message }] },
  },
});

const trustedOrigins = Array.from(
  new Set(
    [
      ...(process.env.CLIENT_URL ? process.env.CLIENT_URL.split(",") : []),
      ...(process.env.BETTER_AUTH_URL
        ? process.env.BETTER_AUTH_URL.split(",")
        : []),
    ]
      .map((origin) => origin.trim().replace(/\/+$/, ""))
      .filter(Boolean),
  ),
);

const isProduction = process.env.NODE_ENV === "production";

export const auth = betterAuth({
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL?.trim(),
  trustedOrigins,

  database: mongodbAdapter(db, { client }),

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
  },

  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // refresh daily
  },

  user: {
    additionalFields: {
      phone: {
        type: "string",
        required: false,
        defaultValue: "",
        validator: {
          input: matches(
            (value) => /^(?:\+?880|0)1[3-9]\d{8}$/.test(value),
            "Please enter a valid Bangladeshi phone number",
          ),
        },
      },
      bloodGroup: {
        type: "string",
        required: false,
        defaultValue: "",
        validator: {
          input: matches(
            (value) => BLOOD_GROUPS.includes(value),
            "Please select a valid blood group",
          ),
        },
      },
      district: {
        type: "string",
        required: false,
        defaultValue: "",
      },
      upazila: {
        type: "string",
        required: false,
        defaultValue: "",
      },
      role: {
        type: "string",
        required: false,
        defaultValue: "donor",
        input: false,
      },
      status: {
        type: "string",
        required: false,
        defaultValue: "active",
        input: false,
      },
    },
  },

  advanced: {
    defaultCookieAttributes: isProduction
      ? { sameSite: "none", secure: true, httpOnly: true }
      : { sameSite: "lax", secure: false, httpOnly: true },
  },

  plugins: [
    bearer(),
    jwt({
      jwt: {
        expirationTime: "7d",
        definePayload: ({ user }) => ({
          id: user.id,
          email: user.email,
          name: user.name,
          role: (user as { role?: string }).role ?? "donor",
          status: (user as { status?: string }).status ?? "active",
        }),
      },
    }),
  ],
});