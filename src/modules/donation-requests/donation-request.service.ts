import { ObjectId } from "mongodb";
import type { DonationStatus, IDonationRequest } from "./donation-request-model.ts";
import { donationRequestCollection } from "./donation-request.collection.ts";
import type {
  CreateDonationRequestInput,
  UpdateDonationRequestInput,
} from "./donation-request.validation.ts";

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

interface ListParams {
  status?: string;
  bloodGroup?: string;
  district?: string;
  search?: string;
  page?: number;
  limit?: number;
}

const createDonationRequest = async (
  data: CreateDonationRequestInput,
  user: {
    id: string;
    name: string;
    email: string;
  },
) => {
  const donationRequest: IDonationRequest = {
    ...data,
    requesterId: user.id,
    requesterName: user.name,
    requesterEmail: user.email,
    status: "pending",
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const result = await donationRequestCollection.insertOne(donationRequest);
  return await donationRequestCollection.findOne({ _id: result.insertedId });
};

const loadPublicPendingRequests = async (params: ListParams = {}) => {
  const page = Math.max(1, Number(params.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(params.limit) || 9));
  const skip = (page - 1) * limit;

  const filter: Record<string, unknown> = { status: "pending" };
  if (params.bloodGroup && params.bloodGroup !== "all") {
    filter.bloodGroup = params.bloodGroup;
  }
  if (params.district && params.district !== "all") {
    filter.recipientDistrict = params.district;
  }

  const [items, total] = await Promise.all([
    donationRequestCollection
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
    donationRequestCollection.countDocuments(filter),
  ]);

  return {
    items,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
};

const loadMyDonationRequests = async (
  user: { id: string; email: string },
  params: ListParams = {},
) => {
  const page = Math.max(1, Number(params.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(params.limit) || 10));
  const skip = (page - 1) * limit;

  const filter: Record<string, unknown> = {
    $or: [{ requesterId: user.id }, { requesterEmail: user.email }],
  };

  if (
    params.status &&
    ["pending", "inprogress", "done", "canceled"].includes(params.status)
  ) {
    filter.status = params.status;
  }

  const [items, total] = await Promise.all([
    donationRequestCollection
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
    donationRequestCollection.countDocuments(filter),
  ]);

  return {
    items,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
};

const loadAllDonationRequests = async (params: ListParams = {}) => {
  const page = Math.max(1, Number(params.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(params.limit) || 10));
  const skip = (page - 1) * limit;

  const filter: Record<string, unknown> = {};

  if (
    params.status &&
    ["pending", "inprogress", "done", "canceled"].includes(params.status)
  ) {
    filter.status = params.status;
  }
  if (params.bloodGroup && params.bloodGroup !== "all") {
    filter.bloodGroup = params.bloodGroup;
  }
  if (params.search && params.search.trim()) {
    const regex = new RegExp(escapeRegex(params.search.trim()), "i");
    filter.$or = [
      { recipientName: regex },
      { hospitalName: regex },
      { recipientDistrict: regex },
      { requesterEmail: regex },
    ];
  }

  const [items, total] = await Promise.all([
    donationRequestCollection
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
    donationRequestCollection.countDocuments(filter),
  ]);

  return {
    items,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
};

const loadDonationRequestById = async (id: string) => {
  if (!ObjectId.isValid(id)) return null;
  return await donationRequestCollection.findOne({ _id: new ObjectId(id) });
};

const updateDonationRequest = async (
  id: string,
  data: UpdateDonationRequestInput,
) => {
  if (!ObjectId.isValid(id)) return null;
  return await donationRequestCollection.findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { ...data, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
};

const updateDonationStatus = async (id: string, status: DonationStatus) => {
  if (!ObjectId.isValid(id)) return null;
  const updateFields: Record<string, unknown> = {
    status,
    updatedAt: new Date(),
  };

  if (status === "pending") {
    updateFields.donorName = undefined;
    updateFields.donorEmail = undefined;
  }

  return await donationRequestCollection.findOneAndUpdate(
    { _id: new ObjectId(id) },
    status === "pending"
      ? {
          $set: { status, updatedAt: new Date() },
          $unset: { donorName: "", donorEmail: "" },
        }
      : { $set: updateFields },
    { returnDocument: "after" },
  );
};

const confirmDonate = async (
  id: string,
  donor: { name: string; email: string },
) => {
  if (!ObjectId.isValid(id)) return null;
  return await donationRequestCollection.findOneAndUpdate(
    { _id: new ObjectId(id), status: "pending" },
    {
      $set: {
        status: "inprogress",
        donorName: donor.name,
        donorEmail: donor.email,
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" },
  );
};

const deleteDonationRequest = async (id: string) => {
  if (!ObjectId.isValid(id)) return false;
  const result = await donationRequestCollection.deleteOne({
    _id: new ObjectId(id),
  });
  return result.deletedCount === 1;
};

export default {
  createDonationRequest,
  loadPublicPendingRequests,
  loadMyDonationRequests,
  loadAllDonationRequests,
  loadDonationRequestById,
  updateDonationRequest,
  updateDonationStatus,
  confirmDonate,
  deleteDonationRequest,
};