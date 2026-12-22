import type { IDonationRequest } from "./donation-request-model.ts";
import { donationRequestCollection } from "./donation-request.collection.ts";
import type { CreateDonationRequestInput } from "./donation-request.validation.ts";

const createDonationRequest = async (
  data: CreateDonationRequestInput,
  user: {
    id: string;
    name: string;
    email: string;
  }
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

  return await donationRequestCollection.findOne({
    _id: result.insertedId,
  });
};

export default {
  createDonationRequest,
};