
const express = require("express");
const router = express.Router();

const {
  getCollegeContent,
} = require("../../controllers/college-website/collegeContentController");

/**
 * @swagger
 * /api/college-content:
 *   get:
 *     summary: Get all MVN College website content
 *     description: |
 *       Fetches content from 8 college database tables.
 *       - about_college, principal, leadership: Returns all columns.
 *       - courses, achievements, life_at_mvn, news_and_events,
 *         organizations: Returns id, slug, name and text.
 *     tags:
 *       - College Content
 *     responses:
 *       200:
 *         description: College content fetched successfully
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
 *                   example: College content fetched successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     about_college:
 *                       type: array
 *                       items:
 *                         type: object
 *                         additionalProperties: true
 *                     principal:
 *                       type: array
 *                       items:
 *                         type: object
 *                         additionalProperties: true
 *                     leadership:
 *                       type: array
 *                       items:
 *                         type: object
 *                         additionalProperties: true
 *                     courses:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/SimpleCollegeContent'
 *                     achievements:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/SimpleCollegeContent'
 *                     life_at_mvn:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/SimpleCollegeContent'
 *                     news_and_events:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/SimpleCollegeContent'
 *                     organizations:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/SimpleCollegeContent'
 *       500:
 *         description: Internal server error
 */

router.get("/", getCollegeContent);

module.exports = router;
