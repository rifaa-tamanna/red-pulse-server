import app from "./app.ts";
import { connectToMongoDB } from "./config/db.ts";

const port = Number(process.env.PORT) || 5000;

app.listen(port, () => {
  connectToMongoDB()
});