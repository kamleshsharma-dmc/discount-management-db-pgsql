// Embedded Shopify app: har backend call ke saath App Bridge ka session token bhejo.
// App Bridge (index.html mein CDN script) `window.shopify` deta hai.

export async function getSessionToken() {
  if (typeof window === "undefined" || !window.shopify?.idToken) {
    throw new Error(
      "Shopify App Bridge not found. Open this app from your Shopify admin."
    );
  }
  return window.shopify.idToken();
}

export async function shopifyFetch(url, options = {}) {
  // eslint-disable-next-line no-unused-vars
  const { credentials, ...rest } = options;
  const headers = new Headers(rest.headers || {});
  headers.set("Authorization", `Bearer ${await getSessionToken()}`);

  let response = await fetch(url, { ...rest, headers });

  // Token expire ho gaya ho to ek baar naye token se retry
  if (
    response.status === 401 &&
    response.headers.get("X-Shopify-Retry-Invalid-Session-Request") === "1"
  ) {
    headers.set("Authorization", `Bearer ${await getSessionToken()}`);
    response = await fetch(url, { ...rest, headers });
  }

  return response;
}
