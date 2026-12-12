
const express = require("express");
const router = express.Router();

const {
  createListingController,
} = require("../../controllers/college-website/listingController");

/**
 * @swagger
 * tags:
 *   name: News & Events Listings
 *   description: News and events listing APIs
 */

/**
 * @swagger
 * /api/news-list:
 *   get:
 *     summary: Get all active news and events
 *     description: Fetches only id, slug, title and text from the news_and_events table.
 *     tags: [News & Events Listings]
 *     responses:
 *       200:
 *         description: News and events fetched successfully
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
 *                   example: News & Events fetched successfully
 *                 total:
 *                   type: integer
 *                   example: 3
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
 *                         example: annual-college-day
 *                       title:
 *                         type: string
 *                         example: Annual College Day Celebration
 *                       text:
 *                         type: string
 *                         nullable: true
 *                         example: College annual day celebration.
 *       500:
 *         description: Internal server error
 */

router.get(
  "/",
  createListingController("news_and_events", "News & Events")
);

module.exports = router;
