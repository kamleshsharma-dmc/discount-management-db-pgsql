import { getShopifyConfig } from "./shopifyConfig.js";
import { getOfflineAccessToken } from "./shopifyTokens.js";
import { getTenantStore, requireCurrentShop } from "./tenantContext.js";

/**
 * Current request ke shop ke liye GraphQL endpoint + access token.
 * Saari services isi ka use karti hain (pehle yeh .env ke SHOPIFY_STORE/SHOPIFY_ADMIN_TOKEN se aata tha).
 */
export async function getShopifyContext(shopOverride) {
  const shop = shopOverride || requireCurrentShop();
  const { apiVersion } = getShopifyConfig();
  const idToken = getTenantStore()?.idToken;
  const accessToken = await getOfflineAccessToken(shop, { idToken });

  return {
    shop,
    accessToken,
    endpoint: `https://${shop}/admin/api/${apiVersion}/graphql.json`,
  };
}

export async function shopifyGraphQL(query, variables = {}, { shop } = {}) {
  const { endpoint, accessToken } = await getShopifyContext(shop);

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": accessToken,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!response.ok) {
    throw new Error(`Shopify HTTP ${response.status}: ${await response.text()}`);
  }

  const json = await response.json();
  if (json.errors?.length) {
    throw new Error(json.errors.map((e) => e.message).join("; "));
  }
  return json.data;
}
