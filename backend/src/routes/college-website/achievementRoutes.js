
const express = require("express");
const router = express.Router();

const {
  createContentController,
} = require("../../controllers/college-website/contentController");

/**
 * @swagger
 * /api/achievements/{slug}:
 *   get:
 *     summary: Get achievement details by slug
 *     tags: [Achievements]
 *     parameters:
 *       - in: path
 *         name: slug
 *         required: true
 *         schema:
 *           type: string
 *         example: naac-accreditation
 *     responses:
 *       200:
 *         description: Achievement fetched successfully
 *       404:
 *         description: Achievement not found
 *       500:
 *         description: Internal server error
 */
router.get("/:slug", createContentController("achievements"));

module.exports = router;
