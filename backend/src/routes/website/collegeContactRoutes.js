
const express = require("express");
const router = express.Router();

const {
    getCollegeContact,
    updateCollegeContact,
} = require("../../controllers/website/collegeContactController");

const {
    verifyToken,
    allowRoles,
} = require("../../middleware/authMiddleware");

/**
 * @swagger
 * tags:
 *   name: College Contact
 *   description: Manage college contact information
 */

/**
 * @swagger
 * /api/website/college-contact:
 *   get:
 *     summary: Get college contact details
 *     tags: [College Contact]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: College contact details fetched successfully
 *       404:
 *         description: College contact details not found
 */
router.get("/", verifyToken, allowRoles("admin"), getCollegeContact);

/**
 * @swagger
 * /api/website/college-contact:
 *   put:
 *     summary: Update college contact details
 *     tags: [College Contact]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - college_name
 *               - address
 *             properties:
 *               college_name:
 *                 type: string
 *               address:
 *                 type: string
 *               city:
 *                 type: string
 *               district:
 *                 type: string
 *               state:
 *                 type: string
 *               pincode:
 *                 type: string
 *               email:
 *                 type: string
 *               email2:
 *                 type: string
 *               email3:
 *                 type: string
 *               phone:
 *                 type: string
 *               phone2:
 *                 type: string
 *               alternate_phone:
 *                 type: string
 *               status:
 *                 type: integer
 *                 enum: [0, 1]
 *     responses:
 *       200:
 *         description: College contact details updated successfully
 *       400:
 *         description: Validation error
 *       404:
 *         description: College contact record not found
 */
router.put("/", verifyToken, allowRoles("admin"), updateCollegeContact);

module.exports = router;
