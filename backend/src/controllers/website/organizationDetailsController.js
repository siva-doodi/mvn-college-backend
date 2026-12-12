const db = require("../../config/db");
const fs = require("fs");
const path = require("path");

const TABLE_NAME = "organization_sub";

const BACKEND_URL = (
    process.env.BACKEND_URL || "http://localhost:5000"
).replace(/\/$/, "");

const UPLOAD_DIRECTORY = path.join(
    __dirname,
    "../../../uploads/website/content-section"
);

// Delete old image safely from shared upload folder
const deleteImage = (imageUrl) => {
    if (!imageUrl) return;

    try {
        const imageName = path.basename(imageUrl.split("?")[0]);

        const imagePath = path.join(
            UPLOAD_DIRECTORY,
            imageName
        );

        if (
            fs.existsSync(imagePath) &&
            path.dirname(imagePath) === UPLOAD_DIRECTORY
        ) {
            fs.unlinkSync(imagePath);
        }
    } catch (error) {
        console.error("Image delete error:", error);
    }
};

// Convert relative image path to full URL
const getFullImageUrl = (imageUrl) => {
    if (!imageUrl) return null;

    if (/^https?:\/\//i.test(imageUrl)) {
        return imageUrl;
    }

    return `${BACKEND_URL}${
        imageUrl.startsWith("/") ? "" : "/"
    }${imageUrl}`;
};

// GET organization details using slug
const getOrganizationDetails = async (req, res) => {
    try {
        const { slug } = req.params;

        if (!slug) {
            return res.status(400).json({
                success: false,
                message: "Organization slug is required",
            });
        }

        // Find organization using slug
        const [organizations] = await db.query(
            `
            SELECT id, slug
            FROM organizations
            WHERE slug = ?
            LIMIT 1
            `,
            [slug]
        );

        if (!organizations.length) {
            return res.status(404).json({
                success: false,
                message: "Organization not found",
            });
        }

        const organization = organizations[0];

        // Find organization details using organization_id
        const [rows] = await db.query(
            `
            SELECT
                id,
                title,
                designation,
                organization_id,
                desc1,
                desc2,
                desc3,
                img1,
                created_at,
                updated_at
            FROM ${TABLE_NAME}
            WHERE organization_id = ?
            ORDER BY id ASC
            LIMIT 1
            `,
            [organization.id]
        );

        if (!rows.length) {
            return res.status(404).json({
                success: false,
                message: "Organization details not found",
                organization,
            });
        }

        const details = rows[0];

        details.img1 = getFullImageUrl(details.img1);

        return res.status(200).json({
            success: true,
            message: "Organization details fetched successfully",
            data: {
                organization,
                details,
            },
        });
    } catch (error) {
        console.error("Get organization details error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch organization details",
        });
    }
};

// UPDATE organization details using slug
const updateOrganizationDetails = async (req, res) => {
    let connection;

    try {
        const { slug } = req.params;
        let { rows } = req.body;

        if (!slug) {
            return res.status(400).json({
                success: false,
                message: "Organization slug is required",
            });
        }

        // Parse rows if sent as JSON string
        if (typeof rows === "string") {
            try {
                rows = JSON.parse(rows);
            } catch (error) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid rows data",
                });
            }
        }

        if (!Array.isArray(rows) || rows.length === 0) {
            return res.status(400).json({
                success: false,
                message: "At least one organization row is required",
            });
        }

        // Find organization using slug
        const [organizations] = await db.query(
            `
            SELECT id, slug
            FROM organizations
            WHERE slug = ?
            LIMIT 1
            `,
            [slug]
        );

        if (!organizations.length) {
            return res.status(404).json({
                success: false,
                message: "Organization not found",
            });
        }

        const organization = organizations[0];

        // Validate rows
        for (let i = 0; i < rows.length; i++) {
            const row = rows[i];

            if (
                !row ||
                typeof row !== "object" ||
                Array.isArray(row)
            ) {
                return res.status(400).json({
                    success: false,
                    message: `Invalid data at row ${i + 1}`,
                });
            }

            if (row.title && row.title.length > 255) {
                return res.status(400).json({
                    success: false,
                    message: `Title at row ${i + 1} cannot exceed 255 characters`,
                });
            }

            if (
                row.designation &&
                row.designation.length > 150
            ) {
                return res.status(400).json({
                    success: false,
                    message: `Designation at row ${i + 1} cannot exceed 150 characters`,
                });
            }
        }

        connection = await db.getConnection();

        await connection.beginTransaction();

        // Delete existing rows only for this organization
        await connection.query(
            `
            DELETE FROM ${TABLE_NAME}
            WHERE organization_id = ?
            `,
            [organization.id]
        );

        // Insert all submitted rows
        for (const row of rows) {
            await connection.query(
                `
                INSERT INTO ${TABLE_NAME}
                (
                    organization_id,
                    title,
                    designation,
                    desc1,
                    desc2,
                    desc3,
                    img1
                )
                VALUES (?, ?, ?, ?, ?, ?, ?)
                `,
                [
                    organization.id,
                    row.title?.trim() || null,
                    row.designation?.trim() || null,
                    row.desc1?.trim() || null,
                    row.desc2?.trim() || null,
                    row.desc3?.trim() || null,
                    row.img1 || null,
                ]
            );
        }

        await connection.commit();

        // Fetch saved rows
        const [savedRows] = await connection.query(
            `
            SELECT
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
            FROM ${TABLE_NAME}
            WHERE organization_id = ?
            ORDER BY id ASC
            `,
            [organization.id]
        );

        // Return full image URLs
        const formattedRows = savedRows.map((row) => ({
            ...row,
            img1: getFullImageUrl(row.img1),
        }));

        return res.status(200).json({
            success: true,
            message: "Organization details updated successfully",
            data: {
                organization,
                rows: formattedRows,
                total: formattedRows.length,
            },
        });
    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        console.error("Update organization details error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update organization details",
        });
    } finally {
        if (connection) {
            connection.release();
        }
    }
};

// GET all organizations for admin list
const getOrganizations = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT
                id,
                slug,
                title AS name,
                \`text\`
            FROM organizations
            WHERE status = 1
            ORDER BY id ASC
        `);

        return res.status(200).json({
            success: true,
            message: "Organizations fetched successfully",
            data: rows,
        });
    } catch (error) {
        console.error("Get organizations error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch organizations",
        });
    }
};

module.exports = {
    getOrganizationDetails,
    updateOrganizationDetails,
    getOrganizations,
};