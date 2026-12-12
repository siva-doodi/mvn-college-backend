
const express = require("express");
const router = express.Router();

const {
  createListingController,
} = require("../../controllers/college-website/listingController");

/**
 * @swagger
 * tags:
 *   name: Course Listings
 *   description: Course listing APIs
 */

/**
 * @swagger
 * /api/course-list:
 *   get:
 *     summary: Get all active courses
 *     description: Fetches only id, slug, title and text from the courses table.
 *     tags: [Course Listings]
 *     responses:
 *       200:
 *         description: Courses fetched successfully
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
 *                   example: Courses fetched successfully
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
 *                         example: bachelor-of-arts
 *                       title:
 *                         type: string
 *                         example: Bachelor of Arts
 *                       text:
 *                         type: string
 *                         nullable: true
 *                         example: Undergraduate programme in Arts.
 *       500:
 *         description: Internal server error
 */

router.get(
  "/",
  createListingController("courses", "Courses")
);

module.exports = router;
