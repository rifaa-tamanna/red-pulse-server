import express, { type Express, type Request, type Response } from "express";
import router from "./routes/index.ts";

const app: Express = express();

// Middleware
app.use(express.json());

app.use('/api/v1', router)

// Test API
app.get("/", (req: Request, res: Response) => {
  res.send("RedPulse API is running!");
});

export default app;
