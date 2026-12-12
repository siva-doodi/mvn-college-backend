
const db = require("../../config/db");

const getOrganizationsByAdministration = async (administration) => {
  const [rows] = await db.query(
    `SELECT 
        os.title,
        os.desc1,
        os.desc2,
        os.desc3,
        os.img1
     FROM organization_sub os
     INNER JOIN organizations o
        ON os.organization_id = o.id
     WHERE o.administration = ?
     AND o.status = 'active'
     ORDER BY os.id ASC`,
    [administration]
  );

  return rows;
};

module.exports = {
  getOrganizationsByAdministration,
};
