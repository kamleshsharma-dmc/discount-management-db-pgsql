import express from "express";

import {
    verifyShopifyWebhook,
    handleOrderCreated,
    handleDiscountDeleted,
} from "../controllers/shopifyWebhookController.js";
import {
    handleAppUninstalled,
    handleCustomersDataRequest,
    handleCustomersRedact,
    handleShopRedact,
} from "../controllers/appWebhookController.js";

const router = express.Router();

// Shopify sends the original raw JSON body.
// HMAC verification must happen before JSON parsing.
// verifyShopifyWebhook req.shop set karta hai aur request ko us shop ke context mein chalata hai.
const raw = express.raw({ type: "application/json" });

router.post("/orders/create", raw, verifyShopifyWebhook, handleOrderCreated);
router.post("/discounts/delete", raw, verifyShopifyWebhook, handleDiscountDeleted);
router.post("/discount_codes/delete", raw, verifyShopifyWebhook, handleDiscountDeleted);

// App lifecycle
router.post("/app/uninstalled", raw, verifyShopifyWebhook, handleAppUninstalled);

// Mandatory compliance (GDPR) webhooks — App Store ke liye zaroori
router.post("/customers/data_request", raw, verifyShopifyWebhook, handleCustomersDataRequest);
router.post("/customers/redact", raw, verifyShopifyWebhook, handleCustomersRedact);
router.post("/shop/redact", raw, verifyShopifyWebhook, handleShopRedact);

export default router;
