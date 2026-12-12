
const express = require("express");
const router = express.Router();

const {
  registerUser,
} = require("../controllers/registrationController");

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register a new student or faculty
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - email
 *               - password
 *             properties:
 *               register_number:
 *                 type: string
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *               role:
 *                 type: string
 *                 enum: [student, faculty]
 *               college_id:
 *                 type: integer
 *               profile_image:
 *                 type: string
 *     responses:
 *       201:
 *         description: Registration successful
 *       400:
 *         description: Validation error
 *       409:
 *         description: Duplicate email or register number
 */
router.post("/register", registerUser);

module.exports = router;
