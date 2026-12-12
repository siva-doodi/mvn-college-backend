
const express = require("express");
const router = express.Router();

const {
    getOrganizations,
    getOrganizationDetails,
    updateOrganizationDetails,
} = require("../../controllers/website/organizationDetailsController");

const {
    verifyToken,
    allowRoles,
} = require("../../middleware/authMiddleware");

/**
 * @swagger
 * tags:
 *   name: Organization Details
 *   description: Manage organization website details
 */

/**
 * @swagger
 * /api/website/organizations:
 *   get:
 *     summary: Get all active organizations
 *     tags: [Organization Details]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Organizations fetched successfully
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */
router.get(
    "/",
    verifyToken,
    allowRoles("admin"),
    getOrganizations
);

/**
 * @swagger
 * /api/website/organizations/{slug}:
 *   get:
 *     summary: Get organization details by slug
 *     tags: [Organization Details]
 *     parameters:
 *       - in: path
 *         name: slug
 *         required: true
 *         schema:
 *           type: string
 *         description: Organization slug
 *         example: chairman
 *     responses:
 *       200:
 *         description: Organization details fetched successfully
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
 *                   example: Organization details fetched successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     organization:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: integer
 *                           example: 2
 *                         slug:
 *                           type: string
 *                           example: chairman
 *                     details:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: integer
 *                           example: 1
 *                         title:
 *                           type: string
 *                           nullable: true
 *                           example: Chairman
 *                         designation:
 *                           type: string
 *                           nullable: true
 *                           example: Chairman of the Institution
 *                         organization_id:
 *                           type: integer
 *                           example: 2
 *                         desc1:
 *                           type: string
 *                           nullable: true
 *                         desc2:
 *                           type: string
 *                           nullable: true
 *                         desc3:
 *                           type: string
 *                           nullable: true
 *                         img1:
 *                           type: string
 *                           nullable: true
 *                           example: http://localhost:5000/uploads/website/content-section/image.webp
 *                         created_at:
 *                           type: string
 *                           format: date-time
 *                         updated_at:
 *                           type: string
 *                           format: date-time
 *       404:
 *         description: Organization or organization details not found
 *       500:
 *         description: Internal server error
 */
router.get(
    "/:slug",
    getOrganizationDetails
);

/**
 * @swagger
 * /api/website/organizations/{slug}:
 *   put:
 *     summary: Update organization details by slug
 *     description: Replace all existing member rows for the selected organization with the submitted rows.
 *     tags: [Organization Details]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: slug
 *         required: true
 *         schema:
 *           type: string
 *         description: Organization slug
 *         example: chairman
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - rows
 *             properties:
 *               rows:
 *                 type: array
 *                 minItems: 1
 *                 description: List of organization members/details to save
 *                 items:
 *                   type: object
 *                   properties:
 *                     title:
 *                       type: string
 *                       maxLength: 255
 *                       nullable: true
 *                       example: Dr. John
 *                     designation:
 *                       type: string
 *                       maxLength: 150
 *                       nullable: true
 *                       example: Chairman
 *                     desc1:
 *                       type: string
 *                       nullable: true
 *                       example: First organization description
 *                     desc2:
 *                       type: string
 *                       nullable: true
 *                       example: Second organization description
 *                     desc3:
 *                       type: string
 *                       nullable: true
 *                       example: Third organization description
 *                     img1:
 *                       type: string
 *                       nullable: true
 *                       example: http://localhost:5000/uploads/website/content-section/image.webp
 *           example:
 *             rows:
 *               - title: Dr. John
 *                 designation: Chairman
 *                 desc1: First description
 *                 desc2: Second description
 *                 desc3: Third description
 *                 img1: http://localhost:5000/uploads/website/content-section/chairman.webp
 *               - title: Dr. David
 *                 designation: Vice Chairman
 *                 desc1: First description
 *                 desc2: Second description
 *                 desc3: Third description
 *                 img1: http://localhost:5000/uploads/website/content-section/vice-chairman.webp
 *     responses:
 *       200:
 *         description: Organization details updated successfully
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
 *                   example: Organization details updated successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     organization:
 *                       type: object
 *                     rows:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: integer
 *                           organization_id:
 *                             type: integer
 *                           title:
 *                             type: string
 *                           designation:
 *                             type: string
 *                           desc1:
 *                             type: string
 *                           desc2:
 *                             type: string
 *                           desc3:
 *                             type: string
 *                           img1:
 *                             type: string
 *                     total:
 *                       type: integer
 *                       example: 2
 *       400:
 *         description: Invalid request or at least one row is required
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Organization not found
 *       500:
 *         description: Internal server error
 */
router.put(
    "/:slug",
    verifyToken,
    allowRoles("admin"),
    updateOrganizationDetails
);

module.exports = router;
