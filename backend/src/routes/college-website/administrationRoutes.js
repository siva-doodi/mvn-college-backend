
const express = require("express");
const router = express.Router();

const {
  getOrganizationsByAdmin,
} = require("../../controllers/college-website/administrationController");

/**
 * @swagger
 * tags:
 *   name: Organization Listings
 *   description: Organization records filtered by administration
 */

/**
 * @swagger
 * /api/organization-list:
 *   get:
 *     summary: Get organizations by administration
 *     description: Returns active organization records matching the supplied administration.
 *     tags: [administartion Listing]
 *     parameters:
 *       - in: query
 *         name: administration
 *         required: true
 *         schema:
 *           type: string
 *           enum:
 *             - Governing Body
 *             - Academic Council
 *         example: Governing Body
 *         description: Administration category to filter records.
 *     responses:
 *       200:
 *         description: Organization records fetched successfully
 *       400:
 *         description: Administration parameter is required
 *       500:
 *         description: Internal server error
 */

router.get("/", getOrganizationsByAdmin);

module.exports = router;
