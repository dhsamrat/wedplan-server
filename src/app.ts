
// import express from "express";
// import cors from "cors";
// import { toNodeHandler } from "better-auth/node";
// import { auth } from "./config/auth.js";

// import serviceRoutes from "./routes/service.route.js";
// import uploadRoutes from "./routes/upload.route.js";
// import adminRoutes from "./routes/admin.route.js";
// import bookingRoutes from "./routes/booking.route.js";
// import subscriptionRoutes from "./routes/subscription.route.js";

// const app = express();

// // CORS configuration
// app.use(
//   cors({
//     origin: process.env.CLIENT_URL || "http://localhost:3000",
//     credentials: true,
//   })
// );

// // Better Auth handler
// // Must be registered before express.json()
// app.all("/api/auth/*splat", toNodeHandler(auth));

// // JSON middleware
// app.use(express.json());

// // API Routes
// app.use("/api/services", serviceRoutes);
// app.use("/api/uploads", uploadRoutes);
// app.use("/api/admin", adminRoutes);
// app.use("/api/bookings", bookingRoutes);
// app.use("/api/subscriptions", subscriptionRoutes);

// // Home route
// app.get("/", (_req, res) => {
//   res.status(200).json({
//     success: true,
//     message: "Welcome to WedPlan API",
//   });
// });

// // Health check
// app.get("/api/health", (_req, res) => {
//   res.status(200).json({
//     success: true,
//     message: "WedPlan Server is running!",
//   });
// });

// export default app;




import express from "express";
import cors from "cors";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./config/auth.js";

import serviceRoutes from "./routes/service.route.js";
import uploadRoutes from "./routes/upload.route.js";
import adminRoutes from "./routes/admin.route.js";
import bookingRoutes from "./routes/booking.route.js";
import subscriptionRoutes from "./routes/subscription.route.js";

import { handleStripeWebhook } from "./controllers/subscription.controller.js";
const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true,
  })
);

// Better Auth handler - Express 5 catch-all route
app.all("/api/auth/{*splat}", toNodeHandler(auth));


// Stripe Webhook - Must be before express.json()
app.post(
  "/api/subscriptions/webhook",
  express.raw({ type: "application/json" }),
  handleStripeWebhook,
);


// JSON middleware
app.use(express.json());

// API Routes
app.use("/api/services", serviceRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/subscriptions", subscriptionRoutes);

// Home route
app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to WedPlan API",
  });
});

// Health check
app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "WedPlan Server is running!",
  });
});

export default app;
