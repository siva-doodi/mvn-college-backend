
const db = require("../../config/db");

const allowedTables = [
  "courses",
  "news_and_events",
  "alumni",
];

const getAllListings = async (table) => {
  if (!allowedTables.includes(table)) {
    throw new Error("Invalid content table");
  }

  const [rows] = await db.query(
    `SELECT id, slug, title, text
     FROM \`${table}\`
     WHERE status = 1
     ORDER BY id ASC`
  );

  return rows;
};

module.exports = {
  getAllListings,
};
