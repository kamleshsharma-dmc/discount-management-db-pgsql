import "dotenv/config";
import express from "express";
import cors from "cors";
import authRoutes from "./routes/authRoutes.js";
import discountRoutes from "./routes/discountRoutes.js";
import { requireShopifySession } from "./middleware/shopifySession.js";
import { connectDB } from "./db/pool.js";
import { runMigrations } from "./db/migrate.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";
import createDiscountRoutes from "./routes/createDiscountRoutes.js";
import influencerRoutes from "./routes/influencerRoutes.js";
import influencerCouponRoutes from "./routes/influencerCouponRoutes.js";
import shopifyWebhookRoutes from "./routes/shopifyWebhookRoutes.js";
import influencerReportRoutes from "./routes/influencerReportRoutes.js";
import collectionRoutes from "./routes/collectionRoutes.js";
import { assertShopifyConfig } from "./lib/shopifyConfig.js";

const app = express();
const PORT = process.env.PORT || 3000;

const allowedOrigins = (process.env.FRONTEND_URL || "")
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      const isLocalOrigin =
        process.env.NODE_ENV !== "production" &&
        /^https?:\/\/(localhost|127\.0\.0\.1):5173$/.test(origin || "");

      if (!origin || allowedOrigins.includes(origin) || isLocalOrigin) {
        callback(null, true);
      } else {
        const error = new Error("Not allowed by CORS: " + origin);
        error.status = 403;
        callback(error);
      }
    },
    allowedHeaders: ["Content-Type", "Authorization"],
    exposedHeaders: ["X-Shopify-Retry-Invalid-Session-Request"],
  })
);

// Webhooks: raw body + HMAC (session token nahi lagta)
app.use("/api/webhooks/shopify", shopifyWebhookRoutes);

app.use(express.json());

// Backend sirf API server hai. App Shopify admin ke andar (frontend) se khulta hai.
app.get("/", (req, res) =>
  res.json({
    ok: true,
    service: "discount-manager-api",
    message: "Open this app from Apps in your Shopify admin.",
  })
);

// Render health check path: /health
app.get("/health", (req, res) => res.json({ ok: true }));

app.use("/api/auth", authRoutes);

// Neeche ke saare routes Shopify session token se protected hain.
// requireShopifySession req.shop set karta hai aur har DB query / Shopify call
// apne aap usi store par scope hoti hai.
app.use("/api/analytics", requireShopifySession, analyticsRoutes);
app.use("/api/influencers", requireShopifySession, influencerRoutes);
app.use("/api/influencer-coupons", requireShopifySession, influencerCouponRoutes);
app.use("/api/discount-creation", requireShopifySession, createDiscountRoutes);
app.use("/api/influencer-reports", requireShopifySession, influencerReportRoutes);
app.use("/api/collections", requireShopifySession, collectionRoutes);
app.use("/api", requireShopifySession, discountRoutes);

// Unknown routes
app.use((req, res) => res.status(404).json({ error: "Not found" }));

// Common error handler
app.use((err, req, res, next) => {
  console.error(err);
  if (res.headersSent) return next(err);
  return res.status(err.status || 500).json({ error: err.message || "Server error" });
});

async function startServer() {
  try {
    assertShopifyConfig();
    await connectDB();
    // Naye tables / columns apne aap ban jaate hain (pehle se bane hon to skip)
    await runMigrations();

    app.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
}

startServer();