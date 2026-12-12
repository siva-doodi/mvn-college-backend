
const express = require("express");
const router = express.Router();

const {
  createContentController,
} = require("../../controllers/college-website/contentController");

/**
 * @swagger
 * /api/news-and-events/{slug}:
 *   get:
 *     summary: Get news and event details by slug
 *     tags: [News and Events]
 *     parameters:
 *       - in: path
 *         name: slug
 *         required: true
 *         schema:
 *           type: string
 *         example: annual-college-day
 *     responses:
 *       200:
 *         description: News or event fetched successfully
 *       404:
 *         description: News or event not found
 *       500:
 *         description: Internal server error
 */
router.get("/:slug", createContentController("news_and_events"));

module.exports = router;
