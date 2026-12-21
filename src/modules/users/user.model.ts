export interface IUser {
  name: string;
  email: string;
  image?: string;
  phone: string;
  bloodGroup: "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";
  district: string;
  upazila: string;
  role: "donor" | "volunteer" | "admin";
  status: "active" | "blocked";
  createdAt: Date;
  updatedAt: Date;
}