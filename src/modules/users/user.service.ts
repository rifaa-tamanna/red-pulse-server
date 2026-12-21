import { fakeUserData } from "./user.data.ts";
import type { IUser } from "./user.model.ts";

const loadAllUsers = async(): Promise<IUser[]> => {
  return fakeUserData;
};

export default {
  loadAllUsers,
};