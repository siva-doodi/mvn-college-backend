const db = require("../../config/db");

const getOrganizationDetailsBySlug = async (slug) => {
    const [rows] = await db.query(
        `SELECT
            os.title,
            os.designation,
            os.desc1,
            os.desc2,
            os.desc3,
            os.img1
        FROM organizations o
        INNER JOIN organization_sub os
            ON os.organization_id = o.id
        WHERE o.slug = ?
        AND o.status = 'active'
        ORDER BY os.id ASC`,
        [slug]
    );

    return rows;
};

module.exports = {
    getOrganizationDetailsBySlug,
};