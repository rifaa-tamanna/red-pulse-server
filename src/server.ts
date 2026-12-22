
import "dotenv/config";
import app from "./app.ts";
import { connectToMongoDB } from "./config/db.ts";

const port = Number(process.env.PORT) || 5000;

const startServer = async () => {
  try {
    await connectToMongoDB();

    app.listen(port, () => {
      console.log(`Server running on port ${port}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

startServer();
