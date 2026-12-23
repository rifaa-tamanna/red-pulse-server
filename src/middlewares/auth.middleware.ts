import "../types/express.d.ts";
import type { Request, Response, NextFunction } from "express";
import { importJWK, jwtVerify, type JWK } from "jose";
import { auth } from "../config/auth.ts";
import { userCollection } from "../modules/users/user.collection.ts";
import type { IUser } from "../modules/users/user.model.ts";

async function verifyBetterAuthJwt(token: string) {
  const parts = token.split(".");
  if (parts.length !== 3) return null;

  const headerJson = Buffer.from(parts[0]!, "base64url").toString("utf8");
  const header = JSON.parse(headerJson) as { kid?: string; alg?: string };
  if (!header.kid) return null;

  const jwks = await auth.api.getJwks();
  const key = jwks.keys.find((k) => k.kid === header.kid);
  if (!key) return null;

  const alg = header.alg || key.alg || "EdDSA";
  const publicKey = await importJWK(key as JWK, alg);
  const baseURL = process.env.BETTER_AUTH_URL?.trim();

  const { payload } = await jwtVerify(token, publicKey, {
    ...(baseURL ? { issuer: baseURL, audience: baseURL } : {}),
    algorithms: [alg],
  });

  if (!payload.sub || typeof payload.email !== "string") return null;

  return {
    id: payload.sub,
    email: payload.email,
  };
}

// 1. Authenticate user using Better Auth session (cookie / bearer) or Better Auth JWT
export const authMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const headers = new Headers();

    Object.entries(req.headers).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        value.forEach((item) => headers.append(key, item));
      } else if (value !== undefined) {
        headers.set(key, value);
      }
    });

    // Try Better Auth session resolution (handles cookies + bearer() session tokens)
    const session = await auth.api.getSession({ headers });

    let email: string | null = session?.user?.email ?? null;
    let sessionUserId: string | null = session?.user?.id ?? null;

    // Fallback: verify Better Auth JWT (Authorization: Bearer <jwt>) via JWKS
    if (!email) {
      const authHeader = req.headers.authorization;
      const bearerToken =
        authHeader && authHeader.startsWith("Bearer ")
          ? authHeader.slice(7).trim()
          : null;

      if (bearerToken && bearerToken.split(".").length === 3) {
        try {
          const jwtUser = await verifyBetterAuthJwt(bearerToken);
          if (jwtUser) {
            email = jwtUser.email;
            sessionUserId = jwtUser.id;
          }
        } catch {
          // Invalid or expired JWT -> fall through to 401
          email = null;
        }
      }
    }

    if (!email) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized! Please login first.",
      });
    }

    const dbUser = await userCollection.findOne({ email });

    if (!dbUser) {
      return res.status(404).json({
        success: false,
        message: "User account not found.",
      });
    }

    req.authSession =
      session ??
      ({
        user: {
          id: sessionUserId ?? dbUser._id.toString(),
          email: dbUser.email,
          name: dbUser.name,
        },
        session: {
          id: "jwt",
          userId: sessionUserId ?? dbUser._id.toString(),
        },
      } as typeof auth.$Infer.Session);

    req.currentUser = dbUser;

    next();
  } catch (error) {
    console.error("Authentication error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error during authentication.",
    });
  }
};

// 2. Check user role
export const requireRole =
  (...roles: Array<IUser["role"]>) =>
  (req: Request, res: Response, next: NextFunction) => {
    const dbUser = req.currentUser;

    if (!req.authSession || !dbUser) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized! Please login first.",
      });
    }

    if (!roles.includes(dbUser.role)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden! You do not have permission.",
      });
    }

    next();
  };

// 3. Check active user status
export const requireActiveUser = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const dbUser = req.currentUser;

  if (!req.authSession || !dbUser) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized! Please login first.",
    });
  }

  if (dbUser.status === "blocked") {
    return res.status(403).json({
      success: false,
      message: "Your account is blocked.",
    });
  }

  next();
};