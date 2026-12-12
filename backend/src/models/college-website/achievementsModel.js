const db = require("../../config/db");
// Get course details by slug
const getCourseBySlug = async (slug) => {
  const [rows] = await db.query(
    `SELECT
      id,
      title,
      subtitle,
      tags,
      slug,
      desc1,
      desc2,
      desc3,
      img1,
      img2,
      img3,
      status
    FROM courses
    WHERE slug = ? AND status = 1
    LIMIT 1`,
    [slug]
  );

  return rows[0] || null;
};

module.exports = {
  getCourseBySlug,
};
