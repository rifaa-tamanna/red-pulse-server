import type { IUser } from "./user.model.ts";

const loadAllUsser = async(): Promise<IUser[]> => {
  return fakeUserData;
};

export default {
  loadAllUsser,
};

export const fakeUserData: IUser[] = [
  {
    name: "Rahim Ahmed",
    email: "rahim@example.com",
    image: "https://example.com/rahim.jpg",
    phone: "01712345678",
    bloodGroup: "A+",
    district: "Dhaka",
    upazila: "Savar",
    role: "donor",
    status: "active",
    createdAt: new Date("2026-12-20"),
    updatedAt: new Date("2026-12-20"),
  },
  {
    name: "Nusrat Jahan",
    email: "nusrat@example.com",
    image: "https://example.com/nusrat.jpg",
    phone: "01812345678",
    bloodGroup: "B+",
    district: "Sylhet",
    upazila: "Beanibazar",
    role: "volunteer",
    status: "active",
    createdAt: new Date("2026-12-20"),
    updatedAt: new Date("2026-12-20"),
  },
  {
    name: "Tanvir Hasan",
    email: "tanvir@example.com",
    image: "https://example.com/tanvir.jpg",
    phone: "01912345678",
    bloodGroup: "O-",
    district: "Chattogram",
    upazila: "Patiya",
    role: "donor",
    status: "blocked",
    createdAt: new Date("2026-12-20"),
    updatedAt: new Date("2026-12-20"),
  },
];
