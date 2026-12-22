// import { userCollection } from "./user.collection.ts";
// import type { IUser } from "./user.model.ts";

// const loadAllUsers = async(): Promise<IUser[]> => {
//   const users = await userCollection.find().toArray();
//   return users;
// };

// export default {
//   loadAllUsers,
// };



import { userCollection } from "./user.collection.ts";
import type { IUser } from "./user.model.ts";

type ProfileUpdateData = Partial<
  Pick<
    IUser,
    "name" | "image" | "phone" | "bloodGroup" | "district" | "upazila"
  >
>;

// Get all users
const loadAllUsers = async (): Promise<IUser[]> => {
  return await userCollection.find().toArray();
};

// Get single user by email
const loadUserByEmail = async (email: string) => {
  return await userCollection.findOne({ email });
};

// Update profile
const updateUserProfile = async (
  email: string,
  data: ProfileUpdateData
) => {
  await userCollection.updateOne(
    { email },
    {
      $set: {
        ...data,
        updatedAt: new Date(),
      },
    }
  );

  return await userCollection.findOne({ email });
};

export default {
  loadAllUsers,
  loadUserByEmail,
  updateUserProfile,
};
