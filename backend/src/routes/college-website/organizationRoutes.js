
const express = require("express");
const router = express.Router();

const {
  createContentController,
} = require("../../controllers/college-website/contentController");

/**
 * @swagger
 * /api/organizations/{slug}:
 *   get:
 *     summary: Get organization details by slug
 *     tags: [Organizations]
 *     parameters:
 *       - in: path
 *         name: slug
 *         required: true
 *         schema:
 *           type: string
 *         example: nss
 *     responses:
 *       200:
 *         description: Organization fetched successfully
 *       404:
 *         description: Organization not found
 *       500:
 *         description: Internal server error
 */
router.get("/:slug", createContentController("organizations"));

module.exports = router;
