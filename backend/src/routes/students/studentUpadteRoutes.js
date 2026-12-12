const express = require("express");
const router = express.Router();

const multer = require("multer");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const {
    verifyToken,
    allowRoles,
} = require("../../middleware/authMiddleware");

const {
    getStudents,
} = require("../../controllers/students/studentController");

const {
    updateStudent,
} = require("../../controllers/students/studentUpdateController");

// =====================================================
// MULTER CONFIGURATION
// =====================================================

const uploadDirectory = path.join(
    process.cwd(),
    "uploads",
    "students"
);

// Create upload directory if it does not exist
fs.mkdirSync(uploadDirectory, {
    recursive: true,
});

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDirectory);
    },

    filename: (req, file, cb) => {
        const extension = path.extname(file.originalname).toLowerCase();

        const filename = `student-${Date.now()}-${crypto.randomUUID()}${extension}`;

        cb(null, filename);
    },
});

// Allowed image types
const fileFilter = (req, file, cb) => {
    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
    ];

    if (!allowedTypes.includes(file.mimetype)) {
        return cb(
            new Error("Only JPG, PNG and WEBP images are allowed.")
        );
    }

    cb(null, true);
};

const uploadStudentImage = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1,
    },
});

// Handle Multer errors
const handleStudentImageUpload = (req, res, next) => {
    uploadStudentImage.single("profile_image")(req, res, (err) => {
        if (!err) {
            return next();
        }

        let message = "Unable to upload profile image.";

        if (err instanceof multer.MulterError) {
            if (err.code === "LIMIT_FILE_SIZE") {
                message = "Profile image must not exceed 5 MB.";
            } else if (err.code === "LIMIT_FILE_COUNT") {
                message = "Only one profile image can be uploaded.";
            } else if (err.code === "LIMIT_UNEXPECTED_FILE") {
                message = "Unexpected file field. Use profile_image.";
            }
        } else {
            message = err.message || message;
        }

        return res.status(400).json({
            success: false,
            message,
        });
    });
};

// =====================================================
// SWAGGER DOCUMENTATION
// =====================================================

/**
 * @swagger
 * tags:
 *   name: Students
 *   description: Student management APIs
 */

/**
 * @swagger
 * /api/students:
 *   get:
 *     summary: Get students with search, department and year filters
 *     description: Fetch paginated students belonging to the authenticated college.
 *     tags: [Students]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search by student name, roll number or phone.
 *
 *       - in: query
 *         name: department_id
 *         schema:
 *           type: integer
 *         description: Filter by department ID.
 *
 *       - in: query
 *         name: year
 *         schema:
 *           type: integer
 *         description: Filter by current academic year.
 *
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *
 *     responses:
 *       200:
 *         description: Students fetched successfully.
 *       401:
 *         description: Unauthorized.
 *       403:
 *         description: Admin access required.
 *       500:
 *         description: Server error.
 */

/**
 * @swagger
 * /api/students/{id}:
 *   put:
 *     summary: Update student personal information
 *     description: Update student name, phone, date of birth and optional profile image.
 *     tags: [Students]
 *     security:
 *       - bearerAuth: []
 *
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: Student ID
 *         schema:
 *           type: integer
 *           example: 10
 *
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - first_name
 *               - last_name
 *             properties:
 *               first_name:
 *                 type: string
 *                 example: Arjun
 *
 *               last_name:
 *                 type: string
 *                 example: Kumar
 *
 *               phone:
 *                 type: string
 *                 example: "9876543210"
 *
 *               date_of_birth:
 *                 type: string
 *                 format: date
 *                 example: "2005-06-15"
 *
 *               profile_image:
 *                 type: string
 *                 format: binary
 *                 description: Optional JPG, PNG or WEBP image (maximum 5 MB).
 *
 *     responses:
 *       200:
 *         description: Student updated successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Student updated successfully.
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 10
 *                     user_id:
 *                       type: integer
 *                       example: 15
 *                     first_name:
 *                       type: string
 *                       example: Arjun
 *                     last_name:
 *                       type: string
 *                       example: Kumar
 *                     full_name:
 *                       type: string
 *                       example: Arjun Kumar
 *                     phone:
 *                       type: string
 *                       example: "9876543210"
 *                     date_of_birth:
 *                       type: string
 *                       example: "2005-06-15"
 *                     profile_image:
 *                       type: string
 *                       example: /uploads/students/student-example.jpg
 *
 *       400:
 *         description: Invalid input or image upload error.
 *
 *       401:
 *         description: Unauthorized.
 *
 *       403:
 *         description: Admin access required or inactive admin.
 *
 *       404:
 *         description: Student not found in your college.
 *
 *       500:
 *         description: Server error.
 */

// =====================================================
// ROUTES
// =====================================================

// PUT /api/students/:id
router.put(
    "/:id",
    verifyToken,
    allowRoles("admin"),
    handleStudentImageUpload,
    updateStudent
);

module.exports = router;