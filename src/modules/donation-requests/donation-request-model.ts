export type BloodGroup =
  | "A+"
  | "A-"
  | "B+"
  | "B-"
  | "AB+"
  | "AB-"
  | "O+"
  | "O-";

export type DonationStatus =
  | "pending"
  | "inprogress"
  | "done"
  | "canceled";

export interface IDonationRequest {
  requesterId: string;
  requesterName: string;
  requesterEmail: string;

  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;

  bloodGroup: BloodGroup;
  donationDate: string;
  donationTime: string;
  requestMessage: string;

  status: DonationStatus;

  donorName?: string;
  donorEmail?: string;

  createdAt: Date;
  updatedAt: Date;
}