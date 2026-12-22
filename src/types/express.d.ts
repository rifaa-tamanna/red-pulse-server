
import type { auth } from "../config/auth.ts";

declare global {
  namespace Express {
    interface Request {
      authSession?: typeof auth.$Infer.Session;
    }
  }
}

export {};
