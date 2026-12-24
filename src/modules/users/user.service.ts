
import { ObjectId } from "mongodb";
import { userCollection } from "./user.collection.ts";
import type { IUser } from "./user.model.ts";

type ProfileUpdateData = Partial<
  Pick<
    IUser,
    "name" | "image" | "phone" | "bloodGroup" | "district" | "upazila"
  >
>;

interface ListUsersParams {
  status?: "all" | "active" | "blocked";
  search?: string;
  page?: number;
  limit?: number;
}

interface SearchDonorsParams {
  bloodGroup?: string;
  district?: string;
  upazila?: string;
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildUserIdFilter(id: string) {
  if (ObjectId.isValid(id)) {
    return { _id: new ObjectId(id) };
  }
  return { email: id };
}

// Get paginated users (Admin)
const loadAllUsers = async (params: ListUsersParams = {}) => {
  const page = Math.max(1, Number(params.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(params.limit) || 10));
  const skip = (page - 1) * limit;

  const filter: Record<string, unknown> = {};

  if (params.status === "active" || params.status === "blocked") {
    filter.status = params.status;
  }

  if (params.search && params.search.trim()) {
    const regex = new RegExp(escapeRegex(params.search.trim()), "i");
    filter.$or = [{ name: regex }, { email: regex }, { district: regex }];
  }

  const [items, total] = await Promise.all([
    userCollection
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
    userCollection.countDocuments(filter),
  ]);

  return {
    items,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
};

// Public donor search
const searchDonors = async (params: SearchDonorsParams) => {
  const filter: Record<string, unknown> = {
    role: "donor",
    status: "active",
  };

  // Filter by blood group
  if (params.bloodGroup?.trim()) {
    filter.bloodGroup = params.bloodGroup.trim();
  }

  // Filter by district
  if (params.district?.trim()) {
    filter.district = new RegExp(
      `^${escapeRegex(params.district.trim())}$`,
      "i",
    );
  }

  // Filter by upazila
  if (params.upazila?.trim()) {
    filter.upazila = new RegExp(
      `^${escapeRegex(params.upazila.trim())}$`,
      "i",
    );
  }

  const donors = await userCollection
    .find(filter, {
      projection: {
        name: 1,
        image: 1,
        phone: 1,
        bloodGroup: 1,
        district: 1,
        upazila: 1,
        role: 1,
      },
    })
    .sort({ createdAt: -1 })
    .limit(100)
    .toArray();

  return donors;
};

// Get single user by email
const loadUserByEmail = async (email: string) => {
  return await userCollection.findOne({ email });
};

// Update profile
const updateUserProfile = async (email: string, data: ProfileUpdateData) => {
  const updateFields: Record<string, unknown> = {
    updatedAt: new Date(),
  };

  if (data.name !== undefined) updateFields.name = data.name;
  if (data.phone !== undefined) updateFields.phone = data.phone;
  if (data.bloodGroup !== undefined) updateFields.bloodGroup = data.bloodGroup;
  if (data.district !== undefined) updateFields.district = data.district;
  if (data.upazila !== undefined) updateFields.upazila = data.upazila;
  if (data.image !== undefined && data.image !== "") {
    updateFields.image = data.image;
  }

  await userCollection.updateOne({ email }, { $set: updateFields });
  return await userCollection.findOne({ email });
};

// Update user status (Admin)
const updateUserStatus = async (
  targetId: string,
  status: IUser["status"],
) => {
  const filter = buildUserIdFilter(targetId);
  return await userCollection.findOneAndUpdate(
    filter,
    { $set: { status, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
};

// Update user role (Admin)
const updateUserRole = async (targetId: string, role: IUser["role"]) => {
  const filter = buildUserIdFilter(targetId);
  return await userCollection.findOneAndUpdate(
    filter,
    { $set: { role, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
};

export default {
  loadAllUsers,
  searchDonors,
  loadUserByEmail,
  updateUserProfile,
  updateUserStatus,
  updateUserRole,
};
