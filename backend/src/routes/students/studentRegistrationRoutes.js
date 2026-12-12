
const express = require("express");
const multer = require("multer");

const {
    verifyToken,
    allowRoles,
} = require("../../middleware/authMiddleware");

const {
    getRegistrationOptions,
    registerStudent,
    bulkRegisterStudents,
} = require("../../controllers/students/studentRegistrationController");

const router = express.Router();

// ========================================================
// AUTHENTICATION AND AUTHORIZATION
// ========================================================

// Only authenticated college administrators can
// access student registration operations.

router.use(verifyToken);
router.use(allowRoles("admin"));

// ========================================================
// MULTER CONFIGURATION
// ========================================================

const upload = multer({
    storage: multer.memoryStorage(),

    limits: {
        fileSize: 5 * 1024 * 1024, // 5 MB
    },

    fileFilter: (req, file, callback) => {
        const allowedExtensions = /\.(xlsx|xls|csv)$/i;

        if (!allowedExtensions.test(file.originalname)) {
            return callback(
                new Error(
                    "Only Excel (.xlsx, .xls) and CSV files are allowed"
                )
            );
        }

        callback(null, true);
    },
});

// ========================================================
// SWAGGER TAGS
// ========================================================

/**
 * @swagger
 * tags:
 *   name: Student Registration
 *   description: Student registration, automatic academic enrollment and bulk registration APIs
 */

// ========================================================
// GET STUDENT REGISTRATION OPTIONS
// ========================================================

/**
 * @swagger
 * /api/students/registration-options:
 *   get:
 *     summary: Get student registration dropdown options
 *     description: Fetch departments, degree programs, academic sessions, regulations, program regulation mappings and semesters for the authenticated administrator's college.
 *     tags: [Student Registration]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: college_id
 *         required: false
 *         schema:
 *           type: integer
 *         example: 1
 *         description: Optional college ID. Must match the authenticated administrator's college.
 *     responses:
 *       200:
 *         description: Registration options fetched successfully
 *       400:
 *         description: Invalid request
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Administrator access required
 *       500:
 *         description: Server error
 */

router.get(
    "/registration-options",
    getRegistrationOptions
);

// ========================================================
// INDIVIDUAL STUDENT REGISTRATION
// ========================================================

/**
 * @swagger
 * /api/students/register:
 *   post:
 *     summary: Register and automatically enroll a student
 *     description: Create a student login account, student profile and academic enrollment in one database transaction.
 *     tags: [Student Registration]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - first_name
 *               - last_name
 *               - email
 *               - password
 *               - department_id
 *               - program_id
 *               - academic_session_id
 *               - roll_number
 *               - registration_number
 *               - admission_date
 *               - current_year
 *               - current_semester
 *             properties:
 *               first_name:
 *                 type: string
 *                 example: Ravi
 *               last_name:
 *                 type: string
 *                 example: Kumar
 *               email:
 *                 type: string
 *                 format: email
 *                 example: ravi@example.com
 *               password:
 *                 type: string
 *                 format: password
 *                 minLength: 8
 *                 example: Ravi@12345
 *               phone:
 *                 type: string
 *                 example: "9876543210"
 *               date_of_birth:
 *                 type: string
 *                 format: date
 *                 example: "2005-05-15"
 *               gender:
 *                 type: string
 *                 example: Male
 *               college_id:
 *                 type: integer
 *                 example: 1
 *                 description: Optional. Automatically resolved from the authenticated administrator.
 *               department_id:
 *                 type: integer
 *                 example: 1
 *               program_id:
 *                 type: integer
 *                 example: 1
 *               academic_session_id:
 *                 type: integer
 *                 example: 1
 *               regulation_id:
 *                 type: integer
 *                 nullable: true
 *                 example: 1
 *                 description: Optional when exactly one active regulation is assigned to the selected program and academic session.
 *               roll_number:
 *                 type: string
 *                 example: MVN001
 *               registration_number:
 *                 type: string
 *                 example: REG001
 *               admission_date:
 *                 type: string
 *                 format: date
 *                 example: "2026-06-01"
 *               current_year:
 *                 type: integer
 *                 minimum: 1
 *                 example: 1
 *               current_semester:
 *                 type: integer
 *                 minimum: 1
 *                 example: 1
 *     responses:
 *       201:
 *         description: Student registered and enrolled successfully
 *       400:
 *         description: Validation error or invalid academic configuration
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Administrator access required
 *       409:
 *         description: Duplicate email, roll number or registration number
 *       500:
 *         description: Server error
 */

router.post(
    "/register",
    registerStudent
);

// ========================================================
// ID-BASED BULK STUDENT REGISTRATION
// ========================================================

/**
 * @swagger
 * /api/students/bulk-register:
 *   post:
 *     summary: Bulk register and automatically enroll students
 *     description: Upload an ID-based Excel or CSV file to register and enroll multiple students. Each student is processed in an independent database transaction.
 *     tags: [Student Registration]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - file
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: Excel (.xlsx, .xls) or CSV file. Maximum size 5 MB and maximum 500 students.
 *     responses:
 *       200:
 *         description: Bulk registration completed with successful and failed record details
 *       400:
 *         description: Invalid file or registration error
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Administrator access required
 *       500:
 *         description: Server error
 */

router.post(
    "/bulk-register",
    upload.single("file"),
    bulkRegisterStudents
);

// ========================================================
// EXPORT ROUTER
// ========================================================

module.exports = router;
