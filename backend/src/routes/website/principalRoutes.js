const express = require("express");
const router = express.Router();

const {
    getPrincipal,
    updatePrincipal,
} = require("../../controllers/website/principalController");

const { verifyToken, allowRoles } = require("../../middleware/authMiddleware");

const contentSectionUpload = require("../../middleware/contentSectionUpload");

/**
 * @swagger
 * tags:
 *   name: Principal
 *   description: Principal section content management
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     Principal:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         section_label:
 *           type: string
 *           example: OUR PRINCIPAL
 *         title:
 *           type: string
 *           example: Dr. Siva Kumar
 *         designation:
 *           type: string
 *           example: Principal
 *         qualification:
 *           type: string
 *           example: Ph.D
 *         image:
 *           type: string
 *           example: http://localhost:5000/uploads/website/content-section/principal.webp
 *         image_title:
 *           type: string
 *           example: Our Principal
 *         image_subtitle:
 *           type: string
 *           example: Leading Our Institution
 *         desc1:
 *           type: string
 *           example: Welcome to our institution.
 *         desc2:
 *           type: string
 *           example: We focus on academic excellence.
 *         desc3:
 *           type: string
 *           example: We encourage student development.
 *         organization:
 *           type: string
 *           example: MVN College
 *         status:
 *           type: boolean
 *           example: true
 *         display_order:
 *           type: integer
 *           example: 0
 * 
 *     PrincipalResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         message:
 *           type: string
 *           example: Principal content fetched successfully
 *         data:
 *           $ref: '#/components/schemas/Principal'
 */

/**
 * @swagger
 * /api/website/principal:
 *   get:
 *     summary: Get Principal content
 *     description: Fetch the Principal section content.
 *     tags: [Principal]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Principal content fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/PrincipalResponse'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       500:
 *         description: Internal server error
 */
router.get(
    "/",
    verifyToken,
    allowRoles("admin"),
    getPrincipal
);

/**
 * @swagger
 * /api/website/principal:
 *   put:
 *     summary: Create or update Principal content
 *     description: Creates the Principal section if it does not exist, otherwise updates the existing record. Supports image upload.
 *     tags: [Principal]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *             properties:
 *               section_label:
 *                 type: string
 *                 example: OUR PRINCIPAL
 *               title:
 *                 type: string
 *                 example: Dr. Siva Kumar
 *               designation:
 *                 type: string
 *                 example: Principal
 *               qualification:
 *                 type: string
 *                 example: Ph.D
 *               image:
 *                 type: string
 *                 format: binary
 *               image_title:
 *                 type: string
 *                 example: Our Principal
 *               image_subtitle:
 *                 type: string
 *                 example: Leading Our Institution
 *               desc1:
 *                 type: string
 *                 example: Welcome to our institution.
 *               desc2:
 *                 type: string
 *                 example: We focus on academic excellence.
 *               desc3:
 *                 type: string
 *                 example: We encourage student development.
 *               organization:
 *                 type: string
 *                 example: MVN College
 *               status:
 *                 type: boolean
 *                 example: true
 *               display_order:
 *                 type: integer
 *                 example: 0
 *     responses:
 *       200:
 *         description: Principal content saved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/PrincipalResponse'
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       500:
 *         description: Internal server error
 */
router.put(
    "/",
    verifyToken,
    allowRoles("admin"),
    contentSectionUpload.single("image"),
    updatePrincipal
);

module.exports = router;