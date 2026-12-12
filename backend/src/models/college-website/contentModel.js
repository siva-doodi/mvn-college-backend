const db = require("../../config/db");

const allowedTables = [
  "achievements",
  "leadership",
  "courses",
  "facilities",
  "alumni",
  "life_at_mvn",
  "news_and_events",
  "why_choose_use",
  "organizations",
];

const getContentBySlug = async (table, slug) => {
  // Check whether the table name is allowed
  if (!allowedTables.includes(table)) {
    throw new Error("Invalid content table");
  }

  // Fetch content using slug
  const [rows] = await db.query(
    `SELECT *
     FROM \`${table}\`
     WHERE slug = ? AND status = 1
     LIMIT 1`,
    [slug]
  );

  return rows[0] || null;
};

module.exports = {
  getContentBySlug,
};