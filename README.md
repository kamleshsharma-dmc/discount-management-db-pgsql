# Discount Manager — Shopify Public App

Backend: Node.js (Express + PostgreSQL) · Frontend: React (Vite), Shopify admin ke andar embedded.

## Kya badla (private -> public app)

| Pehle | Ab |
|---|---|
| `.env` mein ek `SHOPIFY_STORE` + `SHOPIFY_ADMIN_TOKEN` | Har store ka apna token PostgreSQL ki `shops` table mein, install par **token exchange** se (expiring offline token + refresh) |
| Username/password login (`ADMIN_USER`) | Shopify **App Bridge session token** — merchant Shopify admin se seedha andar |
| MongoDB, data sab ek saath | **PostgreSQL**; har table mein `shop` column, har query `WHERE shop = $1` se scoped (`db/repositories/`) |
| Webhooks scripts se ek store par | `shopify.app.toml` mein declared, har install par apne aap |
| GDPR webhooks nahi | `customers/data_request`, `customers/redact`, `shop/redact` + `app/uninstalled` |

### Important files
- `backend/lib/sessionToken.js` — App Bridge JWT verify
- `backend/lib/shopifyTokens.js` — token exchange, refresh, uninstall
- `backend/lib/shopifyClient.js` — current shop ka GraphQL endpoint + token
- `backend/lib/tenantContext.js` — request ka current shop (AsyncLocalStorage)
- `backend/db/migrations/001_init.sql` — saari tables
- `backend/db/migrate.js` — server start par migrations apne aap
- `backend/db/repositories/` — saari SQL queries (store-scoped)
- `backend/scripts/importFromMongo.js` — purana MongoDB data PostgreSQL mein (ek baar)
- `backend/middleware/shopifySession.js` — saare `/api` routes ka auth
- `backend/controllers/appWebhookController.js` — uninstall + GDPR webhooks
- `frontend/src/services/shopifyFetch.js` — har API call mein session token
- `shopify.app.toml` — scopes, webhooks, URLs

## Cron jobs
App mein koi cron / scheduled job nahi hai. Token refresh request ke waqt hota hai,
aur baaki sab (orders, discount delete, uninstall, GDPR) Shopify webhooks se.

## Render par PostgreSQL

1. Render Dashboard -> **New -> Postgres**: Name `discount-manager-db`, Region **Singapore**
   (backend bhi isi region mein), Instance type: testing ke liye Free (30 din), live ke liye Basic.
2. Database page -> **Connect**: *Internal Database URL* aur *External Database URL* copy karo.

## Render par Backend (Web Service)

1. **New -> Web Service** -> GitHub repo chuno.
2. Settings:
   - Root Directory: `backend`
   - Region: database wala hi (Singapore)
   - Build Command: `npm install`
   - Start Command: `npm start`  (start par tables apne aap banti hain)
   - Health Check Path: `/health`
3. **Environment** mein: `DATABASE_URL` (= Internal Database URL), `SHOPIFY_API_KEY`,
   `SHOPIFY_API_SECRET`, `SHOPIFY_API_VERSION`, `FRONTEND_URL`, `NODE_ENV=production`.
4. Deploy ke baad backend ka URL (`https://xxx.onrender.com`) `shopify.app.toml` ke webhook URLs
   aur frontend ke `VITE_API_BASE_URL` mein daalo.

## Local development
```bash
cd backend
cp .env.example .env        # DATABASE_URL = Render ka External URL (ya local Postgres)
npm install
npm run migrate             # tables banao
npm run dev
```

## Purana MongoDB data laana (sirf ek baar)
```bash
cd backend
npm install --no-save mongodb
MONGO_URI="mongodb+srv://..." DATABASE_URL="<External Database URL>" \
  node scripts/importFromMongo.js your-store.myshopify.com
```
Influencers, coupons, assignments, orders aur activity logs naye UUID ke saath copy hote hain.
Script ek hi baar chalao (dobara chalane par activity logs double ho jayenge).

## Shopify app setup
1. Partner Dashboard / Dev Dashboard mein app banao, distribution **Shopify App Store**.
2. `shopify.app.toml` mein `client_id`, `application_url` (frontend URL) aur `YOUR-BACKEND-DOMAIN` replace karo:
   ```bash
   npm i -g @shopify/cli
   shopify app config link
   shopify app deploy      # scopes + webhooks push
   ```
3. Frontend (`frontend/.env.example`): `VITE_API_BASE_URL` aur `VITE_SHOPIFY_API_KEY`, Vercel par deploy.
4. Development store par install karke test karo.

## App Store submit karne se pehle
- Paid app hai to **Shopify Billing API / Shopify App Pricing** lagao (off-platform billing allowed nahi).
- Orders 60 din se purane chahiye to `read_all_orders` scope ki approval maango.
- Listing: icon, screenshots, privacy policy URL, support email, demo video, test instructions.
- Partner account mein identity verification.
- `vercel.json` mein `frame-ancestors` wildcard (`*.myshopify.com`) hai; strict per-shop header chahiye to frontend ko backend se serve karo.

