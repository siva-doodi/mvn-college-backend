
const express = require("express");
const router = express.Router();

const {
  createContentController,
} = require("../../controllers/college-website/contentController");

/**
 * @swagger
 * /api/courses/{slug}:
 *   get:
 *     summary: Get course details by slug
 *     description: Fetch active course details using the course slug.
 *     tags: [Courses]
 *     parameters:
 *       - in: path
 *         name: slug
 *         required: true
 *         description: Unique course slug
 *         schema:
 *           type: string
 *         example: bachelor-of-arts
 *     responses:
 *       200:
 *         description: Course details fetched successfully
 *       400:
 *         description: Course slug is required
 *       404:
 *         description: Course not found
 *       500:
 *         description: Internal server error
 */
router.get("/:slug", createContentController("courses"));

module.exports = router;
