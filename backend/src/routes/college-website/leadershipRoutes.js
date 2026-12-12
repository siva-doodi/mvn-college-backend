
const express = require("express");
const router = express.Router();

const {
  createContentController,
} = require("../../controllers/college-website/contentController");

/**
 * @swagger
 * /api/leadership/{slug}:
 *   get:
 *     summary: Get leadership details by slug
 *     tags: [Leadership]
 *     parameters:
 *       - in: path
 *         name: slug
 *         required: true
 *         schema:
 *           type: string
 *         example: secretary-correspondent
 *     responses:
 *       200:
 *         description: Leadership details fetched successfully
 *       404:
 *         description: Leadership details not found
 *       500:
 *         description: Internal server error
 */
router.get("/:slug", createContentController("leadership"));

module.exports = router;
