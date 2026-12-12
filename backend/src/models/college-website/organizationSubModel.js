const db = require("../../config/db");

const getOrganizationSubBySlug = async (slug) => {
    const [organizations] = await db.query(
        `SELECT
            id,
            title,
            designation,
            slug,
            status
         FROM organizations
         WHERE slug = ?
         AND status = 'active'
         LIMIT 1`,
        [slug]
    );

    if (organizations.length === 0) {
        return null;
    }

    const organization = organizations[0];

    const [members] = await db.query(
        `SELECT
            id,
            organization_id,
            title,
            designation,
            desc1,
            desc2,
            desc3,
            img1,
            created_at,
            updated_at
         FROM organization_sub
         WHERE organization_id = ?
         ORDER BY id ASC`,
        [organization.id]
    );

    return {
        organization: {
            id: organization.id,
            title: organization.title,
            designation: organization.designation,
            slug: organization.slug,
        },
        members,
    };
};

module.exports = {
    getOrganizationSubBySlug,
};