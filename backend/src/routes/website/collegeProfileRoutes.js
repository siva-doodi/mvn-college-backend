
const express = require("express");
const router = express.Router();

const {
    getCollegeProfile,
    getCollegeProfileById,
    updateCollegeProfile,
} = require("../../controllers/website/collegeProfileController");

const {
    verifyToken,
    allowRoles,
} = require("../../middleware/authMiddleware");

const collegeImageFields = require("../../middleware/collegeUpload");

/**
 * @swagger
 * tags:
 *   name: College Profile
 *   description: College profile management APIs
 */

/**
 * @swagger
 * /api/college-profile:
 *   get:
 *     summary: Get active college profile
 *     tags: [College Profile]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: College profile fetched successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: College profile not found
 *       500:
 *         description: Internal server error
 */

/**
 * @swagger
 * /api/college-profile/{id}:
 *   get:
 *     summary: Get college profile by ID
 *     tags: [College Profile]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: College profile fetched successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: College profile not found
 *       500:
 *         description: Internal server error
 *
 *   put:
 *     summary: Update college profile with image and video uploads
 *     description: Logos accept images only. Banner fields accept images or videos including MP4.
 *     tags: [College Profile]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               college_name:
 *                 type: string
 *               college_name_telugu:
 *                 type: string
 *               affiliation:
 *                 type: string
 *               accreditation:
 *                 type: string
 *               recognition:
 *                 type: string
 *               identification:
 *                 type: string
 *               address:
 *                 type: string
 *               is_active:
 *                 type: boolean
 *               college_logo:
 *                 type: string
 *                 format: binary
 *                 description: Image only
 *               university_logo:
 *                 type: string
 *                 format: binary
 *                 description: Image only
 *               bannerimg1:
 *                 type: string
 *                 format: binary
 *                 description: Image or video (MP4, WEBM, MOV, OGG)
 *               bannerimg2:
 *                 type: string
 *                 format: binary
 *                 description: Image or video (MP4, WEBM, MOV, OGG)
 *               bannerimg3:
 *                 type: string
 *                 format: binary
 *                 description: Image or video (MP4, WEBM, MOV, OGG)
 *               bannerimg4:
 *                 type: string
 *                 format: binary
 *                 description: Image or video (MP4, WEBM, MOV, OGG)
 *               bannerimg5:
 *                 type: string
 *                 format: binary
 *                 description: Image or video (MP4, WEBM, MOV, OGG)
 *               bannerimg6:
 *                 type: string
 *                 format: binary
 *                 description: Image or video (MP4, WEBM, MOV, OGG)
 *               bannerimg7:
 *                 type: string
 *                 format: binary
 *                 description: Image or video (MP4, WEBM, MOV, OGG)
 *     responses:
 *       200:
 *         description: College profile updated successfully
 *       400:
 *         description: Invalid input or upload format
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: College profile not found
 *       500:
 *         description: Internal server error
 */
console.log("========== COLLEGE PROFILE ROUTE DEBUG ==========");

console.log("verifyToken:", typeof verifyToken);
console.log("allowRoles:", typeof allowRoles);
console.log("getCollegeProfile:", typeof getCollegeProfile);
console.log("getCollegeProfileById:", typeof getCollegeProfileById);
console.log("updateCollegeProfile:", typeof updateCollegeProfile);
console.log("collegeImageFields:", typeof collegeImageFields);

if (typeof allowRoles === "function") {
    console.log(
        "allowRoles('admin'):",
        typeof allowRoles("admin")
    );
}

console.log("=================================================");
// GET active profile
router.get(
    "/",
    verifyToken,
    allowRoles("admin"),
    getCollegeProfile
);

// GET profile by ID
router.get(
    "/:id",
    verifyToken,
    allowRoles("admin"),
    getCollegeProfileById
);

// UPDATE profile with image/video uploads
router.put(
    "/:id",
    verifyToken,
    allowRoles("admin"),
    collegeImageFields,
    updateCollegeProfile
);

module.exports = router;
