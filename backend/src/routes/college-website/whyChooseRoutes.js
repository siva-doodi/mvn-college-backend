
const express = require("express");
const router = express.Router();

const {
  createContentController,
} = require("../../controllers/college-website/contentController");

/**
 * @swagger
 * tags:
 *   name: Why Choose Us
 *   description: Why Choose Us content management and details
 */

/**
 * @swagger
 * /api/why-choose/{slug}:
 *   get:
 *     summary: Get Why Choose Us details by slug
 *     description: Fetches a Why Choose Us record using its unique slug.
 *     tags: [Why Choose Us]
 *     parameters:
 *       - in: path
 *         name: slug
 *         required: true
 *         schema:
 *           type: string
 *         example: academic-excellence
 *         description: Unique slug of the Why Choose Us section
 *     responses:
 *       200:
 *         description: Content fetched successfully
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
 *                   example: Content fetched successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 1
 *                     title:
 *                       type: string
 *                       example: Academic Excellence
 *                     subtitle:
 *                       type: string
 *                       example: Building Knowledge Through Quality Education
 *                     slug:
 *                       type: string
 *                       example: academic-excellence
 *                     text:
 *                       type: string
 *                       example: Quality education across Arts, Science and Commerce.
 *                     desc1:
 *                       type: string
 *                       example: The college is committed to providing quality higher education.
 *                     desc2:
 *                       type: string
 *                       example: Experienced faculty members support student learning.
 *                     desc3:
 *                       type: string
 *                       example: The institution encourages academic and professional development.
 *                     img1:
 *                       type: string
 *                       example: https://images.unsplash.com/photo-1523050854058-8df90110c9f1
 *       404:
 *         description: Content not found
 *       500:
 *         description: Internal server error
 */
router.get("/:slug", createContentController("why_choose_use"));

module.exports = router;
