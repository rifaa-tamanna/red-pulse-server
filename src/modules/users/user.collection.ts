import { db } from "../../config/db.ts";
import type { IUser } from "./user.model.ts";

export const userCollection = db.collection<IUser>('users')