
const express = require("express");
const router = express.Router();

const {
    getLeadership,
    saveLeadership,
    deleteLeadership,
} = require("../../controllers/website/leadershipController");

const {
    verifyToken,
    allowRoles,
} = require("../../middleware/authMiddleware");

const contentSectionUpload = require("../../middleware/contentSectionUpload");

/**
 * @swagger
 * tags:
 *   name: Leadership
 *   description: Manage college leadership content
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     Leadership:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         section_label:
 *           type: string
 *           example: OUR LEADERSHIP
 *         title:
 *           type: string
 *           example: Our Leadership Team
 *         person_name:
 *           type: string
 *           example: Dr. John Smith
 *         designation:
 *           type: string
 *           example: Chairman
 *         organization:
 *           type: string
 *           example: MVN JS & RVR College of Arts & Science
 *         desc1:
 *           type: string
 *           example: First leadership description
 *         desc2:
 *           type: string
 *           example: Second leadership description
 *         desc3:
 *           type: string
 *           example: Third leadership description
 *         profile_image:
 *           type: string
 *           example: http://localhost:5000/uploads/website/content-section/leadership-image.jpeg
 *         status:
 *           type: boolean
 *           example: true
 *         display_order:
 *           type: integer
 *           example: 1
 *         created_at:
 *           type: string
 *           format: date-time
 *         updated_at:
 *           type: string
 *           format: date-time
 *
 *     LeadershipResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         message:
 *           type: string
 *         data:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/Leadership'
 */

/**
 * @swagger
 * /api/website/leadership:
 *   get:
 *     summary: Get all leadership records
 *     description: Fetch all leadership records ordered by display order.
 *     tags: [Leadership]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Leadership records fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/LeadershipResponse'
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.get(
    "/",
    verifyToken,
    allowRoles("admin"),
    getLeadership
);

/**
 * @swagger
 * /website/leadership:
 *   put:
 *     summary: Create or update leadership record
 *     description: |
 *       Create a new leadership record without providing an id.
 *       Update an existing leadership record by providing its id.
 *       Upload the profile image using multipart/form-data.
 *     tags: [Leadership]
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
 *               - person_name
 *             properties:
 *               id:
 *                 type: integer
 *                 description: Provide this field to update an existing record.
 *                 example: 1
 *               section_label:
 *                 type: string
 *                 example: OUR LEADERSHIP
 *               title:
 *                 type: string
 *                 example: Our Leadership Team
 *               person_name:
 *                 type: string
 *                 example: Dr. John Smith
 *               designation:
 *                 type: string
 *                 example: Chairman
 *               organization:
 *                 type: string
 *                 example: MVN JS & RVR College of Arts & Science
 *               desc1:
 *                 type: string
 *                 example: First leadership description
 *               desc2:
 *                 type: string
 *                 example: Second leadership description
 *               desc3:
 *                 type: string
 *                 example: Third leadership description
 *               profile_image:
 *                 type: string
 *                 format: binary
 *               status:
 *                 type: integer
 *                 enum: [0, 1]
 *                 example: 1
 *               display_order:
 *                 type: integer
 *                 example: 1
 *     responses:
 *       200:
 *         description: Leadership record updated successfully
 *       201:
 *         description: Leadership record created successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Leadership record not found
 *       500:
 *         description: Server error
 */
router.put(
    "/",
    verifyToken,
    allowRoles("admin"),
    contentSectionUpload.single("profile_image"),
    saveLeadership
);

/**
 * @swagger
 * /api/website/leadership/{id}:
 *   delete:
 *     summary: Delete leadership record
 *     description: Delete a leadership record and its uploaded profile image.
 *     tags: [Leadership]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Leadership record ID
 *     responses:
 *       200:
 *         description: Leadership record deleted successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Leadership record not found
 *       500:
 *         description: Server error
 */
router.delete(
    "/:id",
    verifyToken,
    allowRoles("admin"),
    deleteLeadership
);

module.exports = router;
