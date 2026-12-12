
const { QueryTypes } = require("sequelize");
const sequelize = require("../../config/database");
const User = require("../../models/auth/authModel");

const getStudentPasswordStatus = async (req, res) => {
    try {
        // Get authenticated admin ID from JWT middleware.
        const adminId =
            req.user?.id || req.user?.sub;

        if (!adminId) {
            return res.status(401).json({
                success: false,
                message: "Invalid admin session",
            });
        }

        // Read current college_id from database.
        const admin = await User.findByPk(adminId);

        if (
            !admin ||
            admin.role !== "admin" ||
            admin.status !== "active" ||
            !admin.is_active
        ) {
            return res.status(403).json({
                success: false,
                message: "Admin access required",
            });
        }

        if (!admin.college_id) {
            return res.status(403).json({
                success: false,
                message:
                    "Your admin account has no assigned college. Contact the system administrator.",
            });
        }

        const students = await sequelize.query(
            `
            SELECT
                s.id,
                s.registration_number,
                CONCAT_WS(
                    ' ',
                    s.first_name,
                    s.last_name
                ) AS student_name,
                CASE
                    WHEN u.student_password_setup = 1
                    THEN 'Created'
                    ELSE 'Not Created'
                END AS password_status,
                u.student_password_created_at
            FROM students s
            INNER JOIN users u
                ON s.user_id = u.id
            WHERE s.college_id = :collegeId
              AND u.role = 'student'
            ORDER BY s.id ASC
            `,
            {
                replacements: {
                    collegeId: admin.college_id,
                },
                type: QueryTypes.SELECT,
            }
        );

        return res.status(200).json({
            success: true,
            message: "Student password status fetched",
            data: students,
        });
    } catch (error) {
        console.error(
            "Student Password Status Error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Unable to fetch student status",
        });
    }
};

module.exports = {
    getStudentPasswordStatus,
};
