
const express = require("express");
const router = express.Router();

const resultController = require(
    "../../controllers/results/resultController"
);

const uploadResultExcel = require(
    "../../middleware/resultUpload"
);

// =====================================================
// SWAGGER DOCUMENTATION
// =====================================================

/**
 * @swagger
 * tags:
 *   name: Results
 *   description: Student Internal and External Marks Management
 */

/**
 * @swagger
 * components:
 *   schemas:
 *
 *     ResultStudent:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         first_name:
 *           type: string
 *           example: Ravi
 *         last_name:
 *           type: string
 *           example: Kumar
 *         roll_number:
 *           type: string
 *           example: 22CS001
 *         registration_number:
 *           type: string
 *           example: REG2026001
 *
 *     ResultSubject:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         subject_code:
 *           type: string
 *           example: CS101
 *         subject_name:
 *           type: string
 *           example: Programming in C
 *         max_marks:
 *           type: number
 *           example: 100
 *         min_pass_marks:
 *           type: number
 *           example: 35
 *
 *     ResultUploadResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         message:
 *           type: string
 *           example: INTERNAL marks uploaded successfully
 *         data:
 *           type: object
 *           properties:
 *             batch_id:
 *               type: integer
 *               example: 1
 *             assessment_type:
 *               type: string
 *               enum: [INTERNAL, EXTERNAL]
 *             total_records:
 *               type: integer
 *               example: 50
 *             successful_records:
 *               type: integer
 *               example: 50
 *             updated_subject_results:
 *               type: integer
 *               example: 150
 *
 *     ApiError:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: false
 *         message:
 *           type: string
 *           example: Something went wrong
 */

// =====================================================
// 1. GET RESULT MASTER DATA
// =====================================================

/**
 * @swagger
 * /results/master-data:
 *   get:
 *     summary: Get result dropdown master data
 *     description: Get academic sessions, departments and degree programs for result management.
 *     tags: [Results]
 *     responses:
 *       200:
 *         description: Master data fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     academic_sessions:
 *                       type: array
 *                       items:
 *                         type: object
 *                     departments:
 *                       type: array
 *                       items:
 *                         type: object
 *                     programs:
 *                       type: array
 *                       items:
 *                         type: object
 *       500:
 *         description: Server error
 */
router.get(
    "/master-data",
    resultController.getResultMasterData
);

// =====================================================
// 2. GET SEMESTERS
// =====================================================

/**
 * @swagger
 * /results/semesters:
 *   get:
 *     summary: Get semesters by degree program
 *     tags: [Results]
 *     parameters:
 *       - in: query
 *         name: program_id
 *         required: true
 *         schema:
 *           type: integer
 *         example: 1
 *         description: Degree program ID
 *     responses:
 *       200:
 *         description: Semesters fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: integer
 *                         example: 1
 *                       program_id:
 *                         type: integer
 *                         example: 1
 *                       year_number:
 *                         type: integer
 *                         example: 1
 *                       semester_number:
 *                         type: integer
 *                         example: 1
 *                       semester_name:
 *                         type: string
 *                         example: Semester 1
 *       400:
 *         description: program_id is required
 *       404:
 *         description: Degree program not found
 */
router.get(
    "/semesters",
    resultController.getResultSemesters
);

// =====================================================
// 3. GET SUBJECTS
// =====================================================

/**
 * @swagger
 * /results/subjects:
 *   get:
 *     summary: Get subjects by semester
 *     tags: [Results]
 *     parameters:
 *       - in: query
 *         name: program_id
 *         required: true
 *         schema:
 *           type: integer
 *         example: 1
 *       - in: query
 *         name: semester_id
 *         required: true
 *         schema:
 *           type: integer
 *         example: 1
 *     responses:
 *       200:
 *         description: Subjects fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/ResultSubject'
 *       400:
 *         description: Required parameters missing
 *       404:
 *         description: Semester not found
 */
router.get(
    "/subjects",
    resultController.getResultSubjects
);

// =====================================================
// 4. GET STUDENTS
// =====================================================

/**
 * @swagger
 * /results/students:
 *   get:
 *     summary: Get students for result upload
 *     description: Fetch students using academic session, department and degree program.
 *     tags: [Results]
 *     parameters:
 *       - in: query
 *         name: academic_session_id
 *         required: true
 *         schema:
 *           type: integer
 *         example: 1
 *       - in: query
 *         name: department_id
 *         required: true
 *         schema:
 *           type: integer
 *         example: 1
 *       - in: query
 *         name: program_id
 *         required: true
 *         schema:
 *           type: integer
 *         example: 1
 *       - in: query
 *         name: semester_id
 *         required: true
 *         schema:
 *           type: integer
 *         example: 1
 *     responses:
 *       200:
 *         description: Students fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 count:
 *                   type: integer
 *                   example: 50
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/ResultStudent'
 *       400:
 *         description: Required parameters missing
 *       404:
 *         description: Invalid program or semester
 */
router.get(
    "/students",
    resultController.getResultStudents
);

// =====================================================
// 5. DOWNLOAD EXCEL TEMPLATE
// =====================================================

/**
 * @swagger
 * /results/template:
 *   get:
 *     summary: Download student marks Excel template
 *     description: Generate an Excel template containing student details and subject columns.
 *     tags: [Results]
 *     parameters:
 *       - in: query
 *         name: academic_session_id
 *         required: true
 *         schema:
 *           type: integer
 *         example: 1
 *       - in: query
 *         name: department_id
 *         required: true
 *         schema:
 *           type: integer
 *         example: 1
 *       - in: query
 *         name: program_id
 *         required: true
 *         schema:
 *           type: integer
 *         example: 1
 *       - in: query
 *         name: semester_id
 *         required: true
 *         schema:
 *           type: integer
 *         example: 1
 *       - in: query
 *         name: assessment_type
 *         required: true
 *         schema:
 *           type: string
 *           enum: [INTERNAL, EXTERNAL]
 *         example: INTERNAL
 *     responses:
 *       200:
 *         description: Excel template generated successfully
 *         content:
 *           application/vnd.openxmlformats-officedocument.spreadsheetml.sheet:
 *             schema:
 *               type: string
 *               format: binary
 *       400:
 *         description: Invalid parameters
 *       404:
 *         description: No subjects found
 */
router.get(
    "/template",
    resultController.downloadResultTemplate
);

// =====================================================
// 6. UPLOAD EXCEL MARKS
// =====================================================

/**
 * @swagger
 * /results/upload:
 *   post:
 *     summary: Upload Internal or External marks Excel
 *     description: Upload student marks using an Excel file. The assessment_type decides which marks column is updated.
 *     tags: [Results]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - academic_session_id
 *               - department_id
 *               - program_id
 *               - semester_id
 *               - assessment_type
 *               - examination_name
 *               - file
 *             properties:
 *               academic_session_id:
 *                 type: integer
 *                 example: 1
 *               department_id:
 *                 type: integer
 *                 example: 1
 *               program_id:
 *                 type: integer
 *                 example: 1
 *               semester_id:
 *                 type: integer
 *                 example: 1
 *               assessment_type:
 *                 type: string
 *                 enum: [INTERNAL, EXTERNAL]
 *                 example: INTERNAL
 *               examination_name:
 *                 type: string
 *                 example: Mid Semester 1
 *               file:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Marks uploaded successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ResultUploadResponse'
 *       400:
 *         description: Excel validation failed
 *       401:
 *         description: Authenticated user ID not found
 *       404:
 *         description: Selected academic data not found
 *       500:
 *         description: Server error
 */
router.post(
    "/upload",
    uploadResultExcel.single("file"),
    resultController.uploadResultExcel
);

// =====================================================
// 7. GET UPLOAD HISTORY
// =====================================================

/**
 * @swagger
 * /results/uploads:
 *   get:
 *     summary: Get result Excel upload history
 *     description: View uploaded Internal and External result files with pagination and optional filters.
 *     tags: [Results]
 *     parameters:
 *       - in: query
 *         name: academic_session_id
 *         schema:
 *           type: integer
 *         example: 1
 *       - in: query
 *         name: department_id
 *         schema:
 *           type: integer
 *         example: 1
 *       - in: query
 *         name: program_id
 *         schema:
 *           type: integer
 *         example: 1
 *       - in: query
 *         name: semester_id
 *         schema:
 *           type: integer
 *         example: 1
 *       - in: query
 *         name: assessment_type
 *         schema:
 *           type: string
 *           enum: [INTERNAL, EXTERNAL]
 *         example: INTERNAL
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         example: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         example: 10
 *     responses:
 *       200:
 *         description: Upload history fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 count:
 *                   type: integer
 *                   example: 20
 *                 page:
 *                   type: integer
 *                   example: 1
 *                 limit:
 *                   type: integer
 *                   example: 10
 *                 total_pages:
 *                   type: integer
 *                   example: 2
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *       500:
 *         description: Server error
 */
router.get(
    "/uploads",
    resultController.getResultUploadHistory
);

// =====================================================
// 8. GET INDIVIDUAL STUDENT RESULT
// =====================================================

/**
 * @swagger
 * /results/{id}:
 *   get:
 *     summary: Get individual student result
 *     description: Fetch student result details, semester, academic session and subject marks.
 *     tags: [Results]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         example: 1
 *     responses:
 *       200:
 *         description: Student result fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *       404:
 *         description: Student result not found
 *       500:
 *         description: Server error
 */
router.get(
    "/:id",
    resultController.getStudentResultById
);

// =====================================================
// MULTER ERROR HANDLER
// =====================================================

router.use((error, req, res, next) => {
    if (error instanceof Error) {
        return res.status(400).json({
            success: false,
            message: error.message,
        });
    }

    next(error);
});

module.exports = router;
