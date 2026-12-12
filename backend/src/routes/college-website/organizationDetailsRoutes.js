const express = require("express");
const router = express.Router();

const {
    getOrganizationDetailsBySlug,
} = require("../../controllers/college-website/organizationDetailsController");

/**
 * @swagger
 * /api/website/organizations/{slug}:
 *   get:
 *     summary: Get organization sub details by slug
 *     tags:
 *       - Organization Details
 *     parameters:
 *       - in: path
 *         name: slug
 *         required: true
 *         schema:
 *           type: string
 *         example: college-security
 *     responses:
 *       200:
 *         description: Organization sub records fetched successfully
 *       404:
 *         description: Organization details not found
 *       500:
 *         description: Internal server error
 */
router.get(
    "/organizations/:slug",
    getOrganizationDetailsBySlug
);

module.exports = router;