
const express = require("express");
const router = express.Router();

const {
  createContentController,
} = require("../../controllers/college-website/contentController");

/**
 * @swagger
 * /api/facilities/{slug}:
 *   get:
 *     summary: Get facility details by slug
 *     tags: [Facilities]
 *     parameters:
 *       - in: path
 *         name: slug
 *         required: true
 *         schema:
 *           type: string
 *         example: library
 *     responses:
 *       200:
 *         description: Facility fetched successfully
 *       404:
 *         description: Facility not found
 *       500:
 *         description: Internal server error
 */
router.get("/:slug", createContentController("facilities"));

module.exports = router;
