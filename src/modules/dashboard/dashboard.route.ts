import { Router, type Request, type Response } from "express";
import { authMiddleware } from "../../middlewares/auth.middleware.ts";
import { userCollection } from "../users/user.collection.ts";
import { donationRequestCollection } from "../donation-requests/donation-request.collection.ts";

export const dashboardRouter = Router();

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

dashboardRouter.get(
  "/search",
  authMiddleware,
  async (req: Request, res: Response) => {
    try {
      const q = String(req.query.q || "").trim();
      if (q.length < 2) {
        return res.status(200).json({
          success: true,
          data: { users: [], donationRequests: [] },
        });
      }

      const regex = new RegExp(escapeRegex(q), "i");
      const currentUser = req.currentUser;
      const isAdmin = currentUser?.role === "admin";
      const isVolunteer = currentUser?.role === "volunteer";

      const usersPromise = isAdmin
        ? userCollection
            .find(
              { $or: [{ name: regex }, { email: regex }, { district: regex }] },
              { projection: { name: 1, email: 1, image: 1 } },
            )
            .limit(5)
            .toArray()
        : Promise.resolve([]);

      const donationFilter: Record<string, unknown> = {
        $or: [
          { recipientName: regex },
          { recipientDistrict: regex },
          { bloodGroup: regex },
          { hospitalName: regex },
        ],
      };

      if (!isAdmin && !isVolunteer && req.authSession?.user.email) {
        donationFilter.$and = [
          {
            $or: [
              { requesterEmail: req.authSession.user.email },
              { requesterId: req.authSession.user.id },
            ],
          },
        ];
      }

      const donationsPromise = donationRequestCollection
        .find(donationFilter, {
          projection: {
            recipientName: 1,
            recipientDistrict: 1,
            recipientUpazila: 1,
            bloodGroup: 1,
            status: 1,
          },
        })
        .limit(5)
        .toArray();

      const [users, donationRequests] = await Promise.all([
        usersPromise,
        donationsPromise,
      ]);

      return res.status(200).json({
        success: true,
        data: {
          users,
          donationRequests,
        },
      });
    } catch (error) {
      console.error("Dashboard search error:", error);
      return res.status(500).json({
        success: false,
        message: "Search failed",
      });
    }
  },
);