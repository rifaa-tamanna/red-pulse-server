
import express, { type Express, type Request, type Response } from "express";
import cors from "cors";
import router from "./routes/index.ts";

const app: Express = express();

// CORS
app.use(
  cors({
    origin: process.env.BETTER_AUTH_URL,
    credentials: true,
  })
);

// Middleware
app.use(express.json());

// Routes
app.use("/api/v1", router);

// Test API
app.get("/", (req: Request, res: Response) => {
  res.send("RedPulse API is running!");
});

export default app;
