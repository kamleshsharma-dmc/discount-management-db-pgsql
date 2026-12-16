import { Router } from "express";
import { requireShopifySession } from "../middleware/shopifySession.js";

const router = Router();

// Frontend isse check karta hai ki session valid hai aur kaunsa store hai
router.get("/session", requireShopifySession, (req, res) => {
  return res.json({
    authenticated: true,
    shop: req.shop,
    username: req.shop.replace(/\.myshopify\.com$/, ""),
  });
});

export default router;
