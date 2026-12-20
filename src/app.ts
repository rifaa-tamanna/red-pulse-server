import express, { type Express, type Request, type Response } from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app: Express = express();
const port: number = Number(process.env.PORT) || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Test API
app.get("/", (req: Request, res: Response) => {
  res.send("RedPulse API is running");
});

// Start Server
app.listen(port, () => {
  console.log(`RedPulse is running on port ${port}`);
});
