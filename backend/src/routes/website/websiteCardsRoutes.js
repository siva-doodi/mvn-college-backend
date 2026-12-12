
const express = require("express");
const router = express.Router();

const {
    getWebsiteCards,
    updateWebsiteCards,
} = require("../../controllers/website/websiteCardsController");

const {
    verifyToken,
    allowRoles,
} = require("../../middleware/authMiddleware");

const contentSectionUpload = require("../../middleware/contentSectionUpload");

/**
 * @swagger
 * tags:
 *   name: Website Cards
 *   description: Common APIs for website content cards
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     WebsiteCards:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         title:
 *           type: string
 *           example: Why Choose MVN
 *         subtitle:
 *           type: string
 *           nullable: true
 *           example: Our Strengths
 *         text:
 *           type: string
 *           nullable: true
 *           example: Quality education and excellent facilities
 *         slug:
 *           type: string
 *           example: why-choose-mvn
 *         desc1:
 *           type: string
 *           nullable: true
 *         desc2:
 *           type: string
 *           nullable: true
 *         desc3:
 *           type: string
 *           nullable: true
 *         img1:
 *           type: string
 *           nullable: true
 *           example: http://localhost:5000/uploads/website/content-section/image.webp
 *         status:
 *           type: boolean
 *           example: true
 *         created_at:
 *           type: string
 *           format: date-time
 *         updated_at:
 *           type: string
 *           format: date-time
 *
 *     WebsiteCardsUpdate:
 *       type: object
 *       properties:
 *         title:
 *           type: string
 *           example: Why Choose MVN
 *         subtitle:
 *           type: string
 *           example: Our Strengths
 *         text:
 *           type: string
 *         slug:
 *           type: string
 *           example: why-choose-mvn
 *         desc1:
 *           type: string
 *         desc2:
 *           type: string
 *         desc3:
 *           type: string
 *         img1:
 *           type: string
 *           format: binary
 *           description: Optional image upload. Only img1 is supported.
 *         status:
 *           type: boolean
 *           example: true
 */


/**
 * @swagger
 * /api/website/cards/{tableName}:
 *   get:
 *     summary: Get website cards
 *     description: Fetch website content cards with search, pagination, and status filtering. Only img1 is returned.
 *     tags: [Website Cards]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: tableName
 *         required: true
 *         schema:
 *           type: string
 *           enum:
 *             - why_choose_use
 *             - news_and_events
 *             - life_at_mvn
 *             - facilities
 *             - courses
 *             - alumni
 *             - achievements
 *         example: why_choose_use
 *         description: Database table name
 *
 *       - in: query
 *         name: search
 *         required: false
 *         schema:
 *           type: string
 *         example: engineering
 *         description: Search by title, subtitle, text, slug, desc1, desc2, or desc3.
 *
 *       - in: query
 *         name: page
 *         required: false
 *         schema:
 *           type: integer
 *           default: 1
 *           minimum: 1
 *         example: 1
 *         description: Page number
 *
 *       - in: query
 *         name: limit
 *         required: false
 *         schema:
 *           type: integer
 *           default: 10
 *           minimum: 1
 *           maximum: 100
 *         example: 10
 *         description: Number of records per page
 *
 *       - in: query
 *         name: status
 *         required: false
 *         schema:
 *           type: string
 *           enum:
 *             - published
 *             - draft
 *             - "1"
 *             - "0"
 *         example: published
 *         description: Filter records by published or draft status.
 *
 *     responses:
 *       200:
 *         description: Website cards fetched successfully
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
 *                   example: Website cards fetched successfully
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/WebsiteCards'
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     totalRecords:
 *                       type: integer
 *                       example: 25
 *                     currentPage:
 *                       type: integer
 *                       example: 1
 *                     limit:
 *                       type: integer
 *                       example: 10
 *                     totalPages:
 *                       type: integer
 *                       example: 3
 *                     hasNextPage:
 *                       type: boolean
 *                       example: true
 *                     hasPreviousPage:
 *                       type: boolean
 *                       example: false
 *       400:
 *         description: Invalid table name or status
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */


router.get(
    "/:tableName",
    verifyToken,
    allowRoles("admin"),
    getWebsiteCards
);

/**
 * @swagger
 * /api/website/cards/{tableName}/{id}:
 *   put:
 *     summary: Update website card
 *     description: Update an existing record in the selected table. Only img1 can be uploaded. img2 and img3 are not modified.
 *     tags: [Website Cards]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: tableName
 *         required: true
 *         schema:
 *           type: string
 *           enum:
 *             - why_choose_use
 *             - news_and_events
 *             - life_at_mvn
 *             - facilities
 *             - courses
 *             - alumni
 *             - achievements
 *         example: why_choose_use
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         example: 1
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             $ref: '#/components/schemas/WebsiteCardsUpdate'
 *     responses:
 *       200:
 *         description: Website cards updated successfully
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
 *                 data:
 *                   $ref: '#/components/schemas/WebsiteCards'
 *       400:
 *         description: Invalid website page table
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Website cards record not found
 *       500:
 *         description: Internal server error
 */
router.put(
    "/:tableName/:id",
    verifyToken,
    allowRoles("admin"),
    contentSectionUpload.single("img1"),
    updateWebsiteCards
);

module.exports = router;
