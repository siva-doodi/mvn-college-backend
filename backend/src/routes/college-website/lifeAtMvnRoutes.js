
const express = require("express");
const router = express.Router();

const {
  createContentController,
} = require("../../controllers/college-website/contentController");

/**
 * @swagger
 * /api/life-at-mvn/{slug}:
 *   get:
 *     summary: Get Life at MVN details by slug
 *     tags: [Life at MVN]
 *     parameters:
 *       - in: path
 *         name: slug
 *         required: true
 *         schema:
 *           type: string
 *         example: student-life
 *     responses:
 *       200:
 *         description: Life at MVN content fetched successfully
 *       404:
 *         description: Content not found
 *       500:
 *         description: Internal server error
 */
router.get("/:slug", createContentController("life_at_mvn"));

module.exports = router;
