
import "dotenv/config";
import app from "./app.js";
import { connectDB } from "./config/db.js";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`WedPlan Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start WedPlan Server:", error);
    process.exit(1);
  }
};

startServer();
