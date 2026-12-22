import { userCollection } from "./user.collection.ts";
import type { IUser } from "./user.model.ts";

const loadAllUsers = async(): Promise<IUser[]> => {
  const users = await userCollection.find().toArray();
  return users;
};

export default {
  loadAllUsers,
};