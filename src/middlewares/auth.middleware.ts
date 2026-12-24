
import "../types/express.d.ts";

import type { Request, Response, NextFunction } from "express";
import { importJWK, jwtVerify, type JWK } from "jose";

import { auth } from "../config/auth.ts";
import { userCollection } from "../modules/users/user.collection.ts";
import type { IUser } from "../modules/users/user.model.ts";

async function verifyBetterAuthJwt(token: string) {
  const parts = token.split(".");

  if (parts.length !== 3) {
    return null;
  }

  const headerJson = Buffer.from(parts[0]!, "base64url").toString("utf8");

  const header = JSON.parse(headerJson) as {
    kid?: string;
    alg?: string;
  };

  if (!header.kid) {
    return null;
  }

  // Get public keys from Better Auth JWT plugin
  const jwks = await auth.api.getJwks();

  const key = jwks.keys.find(
    (item: JWK) => item.kid === header.kid,
  );

  if (!key) {
    return null;
  }

  const alg = header.alg || key.alg || "EdDSA";

  const publicKey = await importJWK(key, alg);

  const baseURL = process.env.BETTER_AUTH_URL?.trim().replace(/\/+$/, "");

  const { payload } = await jwtVerify(token, publicKey, {
    ...(baseURL
      ? {
        issuer: baseURL,
        audience: baseURL,
      }
      : {}),
    algorithms: [alg],
  });

  if (!payload.sub || typeof payload.email !== "string") {
    return null;
  }

  return {
    id: payload.sub,
    email: payload.email,
  };
}

// 1. Authenticate user using Better Auth session or JWT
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

    console.log("AUTH DEBUG:", {
      hasAuthorization: headers.has("authorization"),
      authorizationStartsWithBearer:
        headers.get("authorization")?.startsWith("Bearer "),
      hasCookie: headers.has("cookie"),
    });

    // First: Try Better Auth session authentication
    const session = await auth.api.getSession({
      headers,
    });

    let email: string | null = session?.user?.email ?? null;

    console.log("SESSION DEBUG:", {
      sessionFound: !!session,
      userFound: !!session?.user,
      emailFound: !!session?.user?.email,
    });

    let sessionUserId: string | null = session?.user?.id ?? null;

    // Fallback: Verify Better Auth JWT
    if (!email) {
      const authHeader = req.headers.authorization;

      const bearerToken = authHeader?.startsWith("Bearer ")
        ? authHeader.slice(7).trim()
        : null;

      if (bearerToken && bearerToken.split(".").length === 3) {
        try {
          const jwtUser = await verifyBetterAuthJwt(bearerToken);

          if (jwtUser) {
            email = jwtUser.email;
            sessionUserId = jwtUser.id;
          }
        } catch (error) {
          console.error("JWT verification failed:", error);
        }
      }
    }

    if (!email) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized! Please login first.",
      });
    }

    // Find user in application database
    const dbUser = await userCollection.findOne({ email });

    if (!dbUser) {
      return res.status(404).json({
        success: false,
        message: "User account not found.",
      });
    }

    // Attach authentication information to request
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

    return next();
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

      return next();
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

  return next();
};
