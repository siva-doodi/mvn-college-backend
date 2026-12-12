const express = require("express");
const router = express.Router();

const {
    getCollegeProfile,
} = require("../../controllers/college-website/collegeProfileController");

/**
 * @swagger
 * tags:
 *   name: College Profile
 *   description: College profile management APIs
 */

/**
 * @swagger
 * /api/college-profile:
 *   get:
 *     summary: Get college profile
 *     tags: [College Profile]
 *     responses:
 *       200:
 *         description: College profile fetched successfully
 *       404:
 *         description: College profile not found
 *       500:
 *         description: Internal server error
 */
 
router.get("/", getCollegeProfile);

module.exports = router;