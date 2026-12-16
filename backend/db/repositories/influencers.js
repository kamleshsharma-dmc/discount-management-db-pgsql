import { query } from "../pool.js";
import { currentShop, mapInfluencer, isValidId } from "./helpers.js";

export async function listInfluencersWithCouponCount() {
  const { rows } = await query(
    `SELECT i.*,
            (SELECT count(*) FROM influencer_coupons c
              WHERE c.shop = i.shop AND c.influencer_id = i.id)
          + (SELECT count(*) FROM influencer_discount_assignments a
              WHERE a.shop = i.shop AND a.influencer_id = i.id) AS coupon_count
       FROM influencers i
      WHERE i.shop = $1
      ORDER BY i.created_at DESC`,
    [currentShop()]
  );
  return rows.map((row) => ({
    ...mapInfluencer(row),
    couponCount: Number(row.coupon_count) || 0,
  }));
}

export async function listInfluencers() {
  const { rows } = await query(
    "SELECT * FROM influencers WHERE shop = $1 ORDER BY created_at DESC",
    [currentShop()]
  );
  return rows.map(mapInfluencer);
}

export async function findInfluencerById(id) {
  if (!isValidId(id)) return null;
  const { rows } = await query(
    "SELECT * FROM influencers WHERE shop = $1 AND id = $2",
    [currentShop(), id]
  );
  return mapInfluencer(rows[0]);
}

export async function findInfluencersByIds(ids) {
  const validIds = ids.filter(isValidId);
  if (validIds.length === 0) return [];
  const { rows } = await query(
    "SELECT * FROM influencers WHERE shop = $1 AND id = ANY($2::uuid[])",
    [currentShop(), validIds]
  );
  return rows.map(mapInfluencer);
}

export async function emailExists(email, { excludeId } = {}) {
  const params = [currentShop(), String(email).trim().toLowerCase()];
  let sql = "SELECT 1 FROM influencers WHERE shop = $1 AND email = $2";
  if (excludeId && isValidId(excludeId)) {
    params.push(excludeId);
    sql += " AND id <> $3";
  }
  const { rowCount } = await query(`${sql} LIMIT 1`, params);
  return rowCount > 0;
}

export async function createInfluencer({ name, email, contactNumber, status = "Active" }) {
  const { rows } = await query(
    `INSERT INTO influencers (shop, name, email, contact_number, status)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [
      currentShop(),
      String(name).trim(),
      String(email).trim().toLowerCase(),
      String(contactNumber).trim(),
      status,
    ]
  );
  return mapInfluencer(rows[0]);
}

const UPDATABLE = {
  name: "name",
  email: "email",
  contactNumber: "contact_number",
  status: "status",
};

export async function updateInfluencer(id, fields) {
  if (!isValidId(id)) return null;
  const sets = [];
  const params = [currentShop(), id];

  for (const [key, column] of Object.entries(UPDATABLE)) {
    if (fields[key] === undefined) continue;
    let value = String(fields[key]).trim();
    if (key === "email") value = value.toLowerCase();
    params.push(value);
    sets.push(`${column} = $${params.length}`);
  }
  if (sets.length === 0) return findInfluencerById(id);

  const { rows } = await query(
    `UPDATE influencers SET ${sets.join(", ")}, updated_at = now()
      WHERE shop = $1 AND id = $2
      RETURNING *`,
    params
  );
  return mapInfluencer(rows[0]);
}

export async function countInfluencers() {
  const { rows } = await query(
    "SELECT count(*)::int AS total FROM influencers WHERE shop = $1",
    [currentShop()]
  );
  return rows[0].total;
}
