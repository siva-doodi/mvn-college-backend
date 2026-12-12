const db = require("../../config/db");
// Get college profile banner images
const getCollegeBanners = async () => {
  const [rows] = await db.query(`
    SELECT 
      bannerimg1,
      bannerimg2,
      bannerimg3,
      bannerimg4,
      bannerimg5,
      bannerimg6,
      bannerimg7
    FROM college_profile
    ORDER BY id ASC
    LIMIT 1
  `);

  return rows[0] || null;
};
// Get all columns from about_college
const getAboutCollege = async () => {
  const [rows] = await db.query(
    "SELECT * FROM about_college WHERE status = 1 ORDER BY id ASC"
  );
  return rows;
};

// Get all columns from principal
const getPrincipal = async () => {
  const [rows] = await db.query(
    "SELECT * FROM principal WHERE status = 1 ORDER BY display_order ASC"
  );
  return rows;
};

// Get all columns from leadership
const getLeadership = async () => {
  const [rows] = await db.query(
    "SELECT * FROM leadership WHERE status = 1 ORDER BY display_order ASC"
  );
  return rows;
};

// Get only id, slug, name and text
// title AS name maps your existing title column to name.
const getwhyChooseUs = async () => {
  const [rows] = await db.query(`
    SELECT id, slug, title AS name, \`text\`,img1
    FROM why_choose_use
    WHERE status = 1
    ORDER BY id ASC
    LIMIT 4
  `);
  return rows;
};
const getCourses = async () => {
  const [rows] = await db.query(`
    SELECT id, slug, title AS name, \`text\`,img1
    FROM courses
    WHERE status = 1
    ORDER BY id ASC
    LIMIT 4
  `);
  return rows;
};
const getFacilities = async () => {
  const [rows] = await db.query(`
    SELECT id, slug, title AS name, \`text\`,img1
    FROM facilities
    WHERE status = 1
    ORDER BY id ASC
  `);
  return rows;
};

const getAchievements = async () => {
  const [rows] = await db.query(`
    SELECT id, slug, title AS name, \`text\`,img1
    FROM achievements
    WHERE status = 1
    ORDER BY id ASC
  `);
  return rows;
};

const getLifeAtMvn = async () => {
  const [rows] = await db.query(`
    SELECT id, slug, title AS name, \`text\`,img1
    FROM life_at_mvn
    WHERE status = 1
    ORDER BY id ASC
  `);
  return rows;
};

const getNewsAndEvents = async () => {
  const [rows] = await db.query(`
    SELECT id, slug, title AS name, \`text\`,img1
    FROM news_and_events
    WHERE status = 1
    ORDER BY id DESC
    LIMIT 3
  `);
  return rows;
};

const getOrganizations = async () => {
  const [rows] = await db.query(`
    SELECT id, slug, title AS name, \`text\`
    FROM organizations
    WHERE status = 1
    ORDER BY id ASC
  `);
  return rows;
};
const getAlumni = async () => {
  const [rows] = await db.query(`
    SELECT id, slug, title AS name, \`text\`,img1
    FROM alumni
    WHERE status = 1
    ORDER BY id ASC
    LIMIT 4
  `);
  return rows;
};
const getCollegeContact = async () => {
  const [rows] = await db.query(`
    SELECT id, college_name, address,phone,phone2,email,email2,email3 
    FROM college_contact
    WHERE status = 1
    ORDER BY id ASC
  `);
  return rows;
};
module.exports = {
  getCollegeBanners,
  getAboutCollege,
  getPrincipal,
  getLeadership,
  getwhyChooseUs,
  getCourses,
  getFacilities,
  getAchievements,
  getLifeAtMvn,
  getNewsAndEvents,
  getAlumni,
  getOrganizations,
  getCollegeContact
};
