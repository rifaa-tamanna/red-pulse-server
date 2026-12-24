
import "./types/express.d.ts";
import express, {
  type Express,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import cors from "cors";
import { toNodeHandler } from "better-auth/node";

import { auth } from "./config/auth.ts";
import { connectToMongoDB } from "./config/db.ts";
import router from "./routes/index.ts";

const app: Express = express();

app.set("trust proxy", 1);

const allowedOrigins = Array.from(
  new Set(
    [
      ...(process.env.CLIENT_URL
        ? process.env.CLIENT_URL.split(",")
        : []),
      ...(process.env.BETTER_AUTH_URL
        ? process.env.BETTER_AUTH_URL.split(",")
        : []),
    ]
      .map((origin) => origin.trim().replace(/\/+$/, ""))
      .filter(Boolean),
  ),
);

// SSLCommerz gateway callbacks receive cross-site form POSTs (often with Origin: null
// or https://sandbox.sslcommerz.com / https://securepay.sslcommerz.com) and are
// verified via the SSLCommerz Validation API rather than browser CORS credentials.
const SSLCOMMERZ_CALLBACK_PATHS = new Set([
  "/api/v1/payments/success",
  "/api/v1/payments/fail",
  "/api/v1/payments/cancel",
  "/api/v1/payments/ipn",
]);

const corsMiddleware = cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);

    const normalized = origin.replace(/\/+$/, "");

    if (allowedOrigins.includes(normalized)) {
      return callback(null, true);
    }

    return callback(new Error(`Origin ${origin} is not allowed by CORS`));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  exposedHeaders: ["set-auth-token"],
});

// CORS (bypass only for SSLCommerz callback endpoints)
app.use((req: Request, res: Response, next: NextFunction) => {
  if (SSLCOMMERZ_CALLBACK_PATHS.has(req.path)) {
    return next();
  }
  return corsMiddleware(req, res, next);
});

// Ensure shared MongoDB singleton is connected before Better Auth or API routes run
// (Required on Vercel serverless where server.ts is not executed).
app.use(async (req: Request, _res: Response, next: NextFunction) => {
  if (req.path === "/") {
    return next();
  }
  try {
    await connectToMongoDB();
    next();
  } catch (error) {
    next(error);
  }
});

// Better Auth Handler
// Must be mounted before express.json()
app.all("/api/auth/{*any}", toNodeHandler(auth));

// Body parsing middleware
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

// Application API routes
app.use("/api/v1", router);

// Health check
app.get("/", (_req: Request, res: Response) => {
  return res.status(200).json({
    success: true,
    message: "RedPulse API is running!",
  });
});

// 404 Handler
app.use((req: Request, res: Response) => {
  return res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// Global Error Handler
app.use(
  (
    err: unknown,
    _req: Request,
    res: Response,
    _next: NextFunction,
  ) => {
    console.error("Server error:", err);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  },
);

export default app;
