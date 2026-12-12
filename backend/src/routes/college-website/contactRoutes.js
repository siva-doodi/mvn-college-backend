
const express = require("express");
const router = express.Router();

const {
  submitContactEnquiry,
} = require("../../controllers/college-website/contactController");

/**
 * @swagger
 * /api/contact:
 *   post:
 *     summary: Submit a contact enquiry
 *     tags: [Contact]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - email
 *               - phone
 *               - subject
 *               - message
 *             properties:
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *               phone:
 *                 type: string
 *               subject:
 *                 type: string
 *                 enum: [admissions, academic, examination, general]
 *               message:
 *                 type: string
 *     responses:
 *       201:
 *         description: Enquiry submitted successfully
 *       400:
 *         description: Validation error
 *       500:
 *         description: Server error
 */
router.post("/", submitContactEnquiry);

module.exports = router;
