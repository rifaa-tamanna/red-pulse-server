import { Router, type Request, type Response } from "express";
import {
  authMiddleware,
  requireRole,
} from "../../middlewares/auth.middleware.ts";
import { userCollection } from "../users/user.collection.ts";
import { donationRequestCollection } from "../donation-requests/donation-request.collection.ts";
import { paymentCollection } from "../payments/payment.collection.ts";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export const statisticsRouter = Router();

// Public impact stats
statisticsRouter.get("/public", async (_req: Request, res: Response) => {
  try {
    const [totalDonors, totalDonationRequests, completedDonations] =
      await Promise.all([
        userCollection.countDocuments({ status: { $ne: "blocked" } }),
        donationRequestCollection.countDocuments({}),
        donationRequestCollection.countDocuments({ status: "done" }),
      ]);

    return res.status(200).json({
      success: true,
      data: { totalDonors, totalDonationRequests, completedDonations },
    });
  } catch (error) {
    console.error("Public stats error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load statistics",
    });
  }
});

// Admin & Volunteer dashboard stats + daily/weekly/monthly charts
statisticsRouter.get(
  "/dashboard",
  authMiddleware,
  requireRole("admin", "volunteer"),
  async (_req: Request, res: Response) => {
    try {
      const now = new Date();
      const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

      const [
        totalDonors,
        totalDonationRequests,
        fundingAgg,
        bloodGroupAgg,
        statusAgg,
        recentDocs,
      ] = await Promise.all([
        userCollection.countDocuments({}),
        donationRequestCollection.countDocuments({}),
        paymentCollection
          .aggregate([
            { $match: { status: "success" } },
            { $group: { _id: null, totalAmount: { $sum: "$amount" } } },
          ])
          .toArray(),
        donationRequestCollection
          .aggregate([{ $group: { _id: "$bloodGroup", count: { $sum: 1 } } }])
          .toArray(),
        donationRequestCollection
          .aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }])
          .toArray(),
        donationRequestCollection
          .find(
            { createdAt: { $gte: sixMonthsAgo } },
            { projection: { createdAt: 1, status: 1 } },
          )
          .toArray(),
      ]);

      const totalFunding = fundingAgg[0]?.totalAmount
        ? Number(fundingAgg[0].totalAmount)
        : 0;

      const statusBreakdown = {
        pending: 0,
        inprogress: 0,
        done: 0,
        canceled: 0,
      };
      for (const row of statusAgg) {
        const key = String(row._id) as keyof typeof statusBreakdown;
        if (key in statusBreakdown) {
          statusBreakdown[key] = Number(row.count || 0);
        }
      }

      const bgMap = new Map<string, number>();
      for (const row of bloodGroupAgg) {
        bgMap.set(String(row._id), Number(row.count || 0));
      }
      const bloodGroupDistribution = BLOOD_GROUPS.map((bloodGroup) => ({
        bloodGroup,
        count: bgMap.get(bloodGroup) || 0,
      }));

      // Daily (last 7 days)
      const daily = [];
      for (let i = 6; i >= 0; i--) {
        const start = new Date(now);
        start.setHours(0, 0, 0, 0);
        start.setDate(start.getDate() - i);
        const end = new Date(start);
        end.setDate(end.getDate() + 1);
        const matching = recentDocs.filter((d) => {
          const dt = new Date(d.createdAt);
          return dt >= start && dt < end;
        });
        daily.push({
          label: start.toLocaleDateString("en-US", {
            weekday: "short",
            day: "numeric",
          }),
          requests: matching.length,
          completed: matching.filter((d) => d.status === "done").length,
        });
      }

      // Weekly (last 6 weeks)
      const weekly = [];
      for (let i = 5; i >= 0; i--) {
        const end = new Date(now);
        end.setHours(23, 59, 59, 999);
        end.setDate(end.getDate() - i * 7);
        const start = new Date(end);
        start.setDate(start.getDate() - 6);
        start.setHours(0, 0, 0, 0);
        const matching = recentDocs.filter((d) => {
          const dt = new Date(d.createdAt);
          return dt >= start && dt <= end;
        });
        weekly.push({
          label: start.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          }),
          requests: matching.length,
          completed: matching.filter((d) => d.status === "done").length,
        });
      }

      // Monthly (last 6 months)
      const monthly = [];
      for (let i = 5; i >= 0; i--) {
        const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
        const matching = recentDocs.filter((d) => {
          const dt = new Date(d.createdAt);
          return dt >= start && dt < end;
        });
        monthly.push({
          label: start.toLocaleDateString("en-US", {
            month: "short",
            year: "2-digit",
          }),
          requests: matching.length,
          completed: matching.filter((d) => d.status === "done").length,
        });
      }

      return res.status(200).json({
        success: true,
        data: {
          totalDonors,
          totalFunding,
          totalDonationRequests,
          statusBreakdown,
          bloodGroupDistribution,
          charts: { daily, weekly, monthly },
        },
      });
    } catch (error) {
      console.error("Dashboard stats error:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch dashboard statistics",
      });
    }
  },
);