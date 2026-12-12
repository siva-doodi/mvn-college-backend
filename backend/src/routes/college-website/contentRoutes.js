
const express = require("express");
const router = express.Router();

const {
  getContentBySlug,
} = require("../../controllers/college-website/contentController");

/**
 * @swagger
 * tags:
 *   name: College Content
 *   description: Dynamic APIs for college website content
 */

/**
 * @swagger
 * /api/content/{table}/{slug}:
 *   get:
 *     summary: Get college content by table name and slug
 *     description: Fetch one active record from achievements, leadership, facilities, alumni, life_at_mvn, news_and_events, or organizations.
 *     tags:
 *       - College Content
 *
 *     parameters:
 *       - in: path
 *         name: table
 *         required: true
 *         description: Allowed database table name
 *         schema:
 *           type: string
 *           enum:
 *             - achievements
 *             - leadership
 *             - facilities
 *             - alumni
 *             - life_at_mvn
 *             - news_and_events
 *             - organizations
 *         example: achievements
 *
 *       - in: path
 *         name: slug
 *         required: true
 *         description: Unique content slug
 *         schema:
 *           type: string
 *         example: naac-accreditation
 *
 *     responses:
 *       200:
 *         description: Content details fetched successfully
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
 *                   example: Content details fetched successfully
 *                 data:
 *                   type: object
 *
 *       400:
 *         description: Invalid table name or missing parameters
 *
 *       404:
 *         description: Content not found
 *
 *       500:
 *         description: Internal server error
 */

// GET content details by table name and slug
router.get("/:table/:slug", getContentBySlug);

module.exports = router;
