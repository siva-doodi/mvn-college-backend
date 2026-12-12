
const express = require("express");
const router = express.Router();

const {
  createListingController,
} = require("../../controllers/college-website/listingController");

/**
 * @swagger
 * tags:
 *   name: Alumni Listings
 *   description: Alumni listing APIs
 */

/**
 * @swagger
 * /api/alumni-list:
 *   get:
 *     summary: Get all active alumni sections
 *     description: Fetches only id, slug, title and text from the alumni table.
 *     tags: [Alumni Listings]
 *     responses:
 *       200:
 *         description: Alumni fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Alumni fetched successfully
 *                 total:
 *                   type: integer
 *                   example: 4
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: integer
 *                         example: 1
 *                       slug:
 *                         type: string
 *                         example: alumni-association
 *                       title:
 *                         type: string
 *                         example: Alumni Association
 *                       text:
 *                         type: string
 *                         nullable: true
 *                         example: A vibrant community of graduates connected with MVN.
 *       500:
 *         description: Internal server error
 */

router.get(
  "/",
  createListingController("alumni", "Alumni")
);

module.exports = router;
