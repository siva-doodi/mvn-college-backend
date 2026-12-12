
const db = require("../../config/db");

const TABLE_NAME = "college_contact";

// GET college contact details
const getCollegeContact = async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT
                id,
                college_name,
                address,
                city,
                district,
                state,
                pincode,
                email,
                email2,
                email3,
                phone,
                phone2,
                alternate_phone,
                status,
                created_at,
                updated_at
            FROM ${TABLE_NAME}
            WHERE id = 1
            LIMIT 1`
        );

        if (!rows.length) {
            return res.status(404).json({
                success: false,
                message: "College contact details not found",
                data: null,
            });
        }

        return res.status(200).json({
            success: true,
            message: "College contact details fetched successfully",
            data: rows[0],
        });
    } catch (error) {
        console.error("Get College Contact Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch college contact details",
        });
    }
};

// UPDATE college contact details
const updateCollegeContact = async (req, res) => {
    try {
        const {
            college_name,
            address,
            city,
            district,
            state,
            pincode,
            email,
            email2,
            email3,
            phone,
            phone2,
            alternate_phone,
            status,
        } = req.body;

        if (!college_name || !college_name.trim()) {
            return res.status(400).json({
                success: false,
                message: "College name is required",
            });
        }

        if (!address || !address.trim()) {
            return res.status(400).json({
                success: false,
                message: "College address is required",
            });
        }

        // Check existing single record
        const [existingRows] = await db.query(
            `SELECT id FROM ${TABLE_NAME} WHERE id = 1 LIMIT 1`
        );

        if (!existingRows.length) {
            return res.status(404).json({
                success: false,
                message: "College contact record not found",
            });
        }

        await db.query(
            `UPDATE ${TABLE_NAME}
            SET
                college_name = ?,
                address = ?,
                city = ?,
                district = ?,
                state = ?,
                pincode = ?,
                email = ?,
                email2 = ?,
                email3 = ?,
                phone = ?,
                phone2 = ?,
                alternate_phone = ?,
                status = ?
            WHERE id = 1`,
            [
                college_name.trim(),
                address.trim(),
                city?.trim() || null,
                district?.trim() || null,
                state?.trim() || null,
                pincode?.trim() || null,
                email?.trim() || null,
                email2?.trim() || null,
                email3?.trim() || null,
                phone?.trim() || null,
                phone2?.trim() || null,
                alternate_phone?.trim() || null,
                status === undefined ? 1 : Number(status),
            ]
        );

        const [updatedRows] = await db.query(
            `SELECT *
             FROM ${TABLE_NAME}
             WHERE id = 1
             LIMIT 1`
        );

        return res.status(200).json({
            success: true,
            message: "College contact details updated successfully",
            data: updatedRows[0],
        });
    } catch (error) {
        console.error("Update College Contact Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update college contact details",
        });
    }
};

module.exports = {
    getCollegeContact,
    updateCollegeContact,
};
