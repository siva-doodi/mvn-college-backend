const db = require("../../config/db");

// Get College Profile
const getCollegeProfile = async () => {
    const [rows] = await db.query(
        `SELECT *
         FROM college_profile
         ORDER BY id ASC
         LIMIT 1`
    );

    return rows[0] || null;
};

module.exports = {
    getCollegeProfile,
};