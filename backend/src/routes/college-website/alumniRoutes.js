
const express = require("express");
const router = express.Router();

const {
  createContentController,
} = require("../../controllers/college-website/contentController");

/**
 * @swagger
 * /api/alumni/{slug}:
 *   get:
 *     summary: Get alumni details by slug
 *     tags: [Alumni]
 *     parameters:
 *       - in: path
 *         name: slug
 *         required: true
 *         schema:
 *           type: string
 *         example: alumni-association
 *     responses:
 *       200:
 *         description: Alumni details fetched successfully
 *       404:
 *         description: Alumni details not found
 *       500:
 *         description: Internal server error
 */
router.get("/:slug", createContentController("alumni"));

module.exports = router;
