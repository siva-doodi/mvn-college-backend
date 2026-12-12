
const express = require("express");
const router = express.Router();

const {
    getAboutUs,
    updateAboutUs,
} = require("../../controllers/website/aboutUsController");

const {
    verifyToken,
    allowRoles,
} = require("../../middleware/authMiddleware");

const contentSectionUpload = require("../../middleware/contentSectionUpload");

/**
 * @swagger
 * tags:
 *   name: About Us
 *   description: About Us content management
 */

/**
 * @swagger
 * /api/website/about-us:
 *   get:
 *     summary: Get About Us content
 *     tags: [About Us]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: About Us content fetched successfully
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */
router.get(
    "/",
    verifyToken,
    allowRoles("admin"),
    getAboutUs
);

/**
 * @swagger
 * /api/website/about-us:
 *   put:
 *     summary: Create or update About Us content
 *     tags: [About Us]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *             properties:
 *               section_label:
 *                 type: string
 *               title:
 *                 type: string
 *               subtitle:
 *                 type: string
 *               image:
 *                 type: string
 *                 format: binary
 *               image_title:
 *                 type: string
 *               image_location:
 *                 type: string
 *               desc1:
 *                 type: string
 *               desc2:
 *                 type: string
 *               desc3:
 *                 type: string
 *               stat1_value:
 *                 type: string
 *               stat1_label:
 *                 type: string
 *               stat2_value:
 *                 type: string
 *               stat2_label:
 *                 type: string
 *               stat3_value:
 *                 type: string
 *               stat3_label:
 *                 type: string
 *               status:
 *                 type: integer
 *     responses:
 *       200:
 *         description: About Us content saved successfully
 *       400:
 *         description: Validation error or invalid image
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */
router.put(
    "/",
    verifyToken,
    allowRoles("admin"),
    contentSectionUpload.single("image"),
    updateAboutUs
);

module.exports = router;
