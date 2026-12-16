export function getShopifyConfig() {
  return {
    apiKey: process.env.SHOPIFY_API_KEY,
    apiSecret: process.env.SHOPIFY_API_SECRET,
    apiVersion: process.env.SHOPIFY_API_VERSION || process.env.API_VERSION || "2026-10",
  };
}

export function isValidShop(shop) {
  return (
    typeof shop === "string" &&
    /^[a-zA-Z0-9][a-zA-Z0-9-]*\.myshopify\.com$/.test(shop)
  );
}

export function assertShopifyConfig() {
  const { apiKey, apiSecret } = getShopifyConfig();
  const missing = [];
  if (!apiKey) missing.push("SHOPIFY_API_KEY");
  if (!apiSecret) missing.push("SHOPIFY_API_SECRET");
  if (missing.length) {
    throw new Error(`Missing env: ${missing.join(", ")}`);
  }
}
