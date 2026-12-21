
const express = require("express");
const router = express.Router();

const {
    verifyToken,
    allowRoles,
} = require("../../middleware/authMiddleware");

const master = require("../../controllers/master/masterController");

/**
 * @swagger
 * tags:
 *   name: Master Data
 *   description: College master data management APIs
 */

/**
 * @swagger
 * components:
 *   securitySchemes:
 *     bearerAuth:
 *       type: http
 *       scheme: bearer
 *       bearerFormat: JWT
 *
 *   schemas:
 *     Department:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *         college_id:
 *           type: integer
 *         name:
 *           type: string
 *         department_code:
 *           type: string
 *         description:
 *           type: string
 *         is_active:
 *           type: boolean
 *
 *     DepartmentInput:
 *       type: object
 *       required:
 *         - name
 *         - department_code
 *       properties:
 *         name:
 *           type: string
 *         department_code:
 *           type: string
 *         description:
 *           type: string
 *
 *     Program:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *         college_id:
 *           type: integer
 *         department_id:
 *           type: integer
 *         program_name:
 *           type: string
 *         program_code:
 *           type: string
 *         degree_type:
 *           type: string
 *         duration_years:
 *           type: integer
 *         semesters_per_year:
 *           type: integer
 *         total_semesters:
 *           type: integer
 *         description:
 *           type: string
 *         is_active:
 *           type: boolean
 *
 *     ProgramInput:
 *       type: object
 *       required:
 *         - department_id
 *         - program_name
 *         - program_code
 *         - degree_type
 *       properties:
 *         department_id:
 *           type: integer
 *         program_name:
 *           type: string
 *         program_code:
 *           type: string
 *         degree_type:
 *           type: string
 *         duration_years:
 *           type: integer
 *         semesters_per_year:
 *           type: integer
 *         total_semesters:
 *           type: integer
 *         description:
 *           type: string
 *
 *     AcademicSession:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *         college_id:
 *           type: integer
 *         session_name:
 *           type: string
 *         start_date:
 *           type: string
 *           format: date
 *         end_date:
 *           type: string
 *           format: date
 *         is_current:
 *           type: boolean
 *         is_active:
 *           type: boolean
 *
 *     AcademicSessionInput:
 *       type: object
 *       required:
 *         - session_name
 *         - start_date
 *         - end_date
 *       properties:
 *         session_name:
 *           type: string
 *         start_date:
 *           type: string
 *           format: date
 *         end_date:
 *           type: string
 *           format: date
 *         is_current:
 *           type: boolean
 *
 *     Semester:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *         program_id:
 *           type: integer
 *         year_number:
 *           type: integer
 *         semester_number:
 *           type: integer
 *         semester_name:
 *           type: string
 *         is_active:
 *           type: boolean
 *
 *     SemesterInput:
 *       type: object
 *       required:
 *         - program_id
 *         - year_number
 *         - semester_number
 *         - semester_name
 *       properties:
 *         program_id:
 *           type: integer
 *         year_number:
 *           type: integer
 *         semester_number:
 *           type: integer
 *         semester_name:
 *           type: string
 *
 *     Subject:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *         semester_id:
 *           type: integer
 *         subject_code:
 *           type: string
 *         subject_name:
 *           type: string
 *         subject_type:
 *           type: string
 *         credits:
 *           type: number
 *         max_marks:
 *           type: number
 *         min_pass_marks:
 *           type: number
 *         is_active:
 *           type: boolean
 *
 *     SubjectInput:
 *       type: object
 *       required:
 *         - semester_id
 *         - subject_code
 *         - subject_name
 *         - subject_type
 *       properties:
 *         semester_id:
 *           type: integer
 *         subject_code:
 *           type: string
 *         subject_name:
 *           type: string
 *         subject_type:
 *           type: string
 *           example: THEORY
 *
 *     SubjectType:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *         college_id:
 *           type: integer
 *         type_name:
 *           type: string
 *           example: WORKSHOP
 *         is_active:
 *           type: boolean
 *
 *     SubjectTypeInput:
 *       type: object
 *       required:
 *         - type_name
 *       properties:
 *         type_name:
 *           type: string
 *           maxLength: 50
 *           example: WORKSHOP
 *
 *     StatusInput:
 *       type: object
 *       required:
 *         - is_active
 *       properties:
 *         is_active:
 *           type: boolean
 *
 *     ApiResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *         message:
 *           type: string
 *         data:
 *           type: object
 */

// All master routes require admin authentication.
router.use(verifyToken, allowRoles("admin"));

// ========================================
// MASTER DATA
// ========================================

/**
 * @swagger
 * /api/master-data:
 *   get:
 *     summary: Get master data for dropdowns
 *     tags: [Master Data]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Master data retrieved
 */
router.get("/", master.getMasterData);

// ========================================
// DEPARTMENTS
// ========================================

/**
 * @swagger
 * /api/master-data/departments:
 *   get:
 *     summary: Get departments
 *     tags: [Departments]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Departments retrieved
 *   post:
 *     summary: Create department
 *     tags: [Departments]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/DepartmentInput'
 *     responses:
 *       201:
 *         description: Department created
 */
router.get("/departments", master.getDepartments);
router.post("/departments", master.createDepartment);

/**
 * @swagger
 * /api/master-data/departments/{id}:
 *   put:
 *     summary: Update department
 *     tags: [Departments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Department updated
 */
router.put("/departments/:id", master.updateDepartment);

/**
 * @swagger
 * /api/master-data/departments/{id}/status:
 *   patch:
 *     summary: Change department status
 *     tags: [Departments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Department status updated
 */
router.patch(
    "/departments/:id/status",
    master.updateDepartmentStatus
);

// ========================================
// DEGREE PROGRAMS
// ========================================

/**
 * @swagger
 * /api/master-data/programs:
 *   get:
 *     summary: Get degree programs
 *     tags: [Degree Programs]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Programs retrieved
 *   post:
 *     summary: Create degree program
 *     tags: [Degree Programs]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ProgramInput'
 *     responses:
 *       201:
 *         description: Program created
 */
router.get("/programs", master.getPrograms);
router.post("/programs", master.createProgram);

/**
 * @swagger
 * /api/master-data/programs/{id}:
 *   put:
 *     summary: Update degree program
 *     tags: [Degree Programs]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Program updated
 */
router.put("/programs/:id", master.updateProgram);

/**
 * @swagger
 * /api/master-data/programs/{id}/status:
 *   patch:
 *     summary: Change program status
 *     tags: [Degree Programs]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Program status updated
 */
router.patch(
    "/programs/:id/status",
    master.updateProgramStatus
);

// ========================================
// ACADEMIC SESSIONS
// ========================================

/**
 * @swagger
 * /api/master-data/academic-sessions:
 *   get:
 *     summary: Get academic sessions
 *     tags: [Academic Sessions]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Sessions retrieved
 *   post:
 *     summary: Create academic session
 *     tags: [Academic Sessions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AcademicSessionInput'
 *     responses:
 *       201:
 *         description: Session created
 */
router.get(
    "/academic-sessions",
    master.getAcademicSessions
);
router.post(
    "/academic-sessions",
    master.createAcademicSession
);

/**
 * @swagger
 * /api/master-data/academic-sessions/{id}:
 *   put:
 *     summary: Update academic session
 *     tags: [Academic Sessions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Session updated
 */
router.put(
    "/academic-sessions/:id",
    master.updateAcademicSession
);

// ========================================
// SEMESTERS
// ========================================

/**
 * @swagger
 * /api/master-data/semesters:
 *   get:
 *     summary: Get semesters
 *     tags: [Semesters]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Semesters retrieved
 *   post:
 *     summary: Create semester
 *     tags: [Semesters]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/SemesterInput'
 *     responses:
 *       201:
 *         description: Semester created
 */
router.get("/semesters", master.getSemesters);
router.post("/semesters", master.createSemester);

/**
 * @swagger
 * /api/master-data/semesters/{id}:
 *   put:
 *     summary: Update semester
 *     tags: [Semesters]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Semester updated
 */
router.put("/semesters/:id", master.updateSemester);

// ========================================
// SUBJECTS
// ========================================

/**
 * @swagger
 * /api/master-data/subjects:
 *   get:
 *     summary: Get subjects
 *     tags: [Subjects]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Subjects retrieved
 *   post:
 *     summary: Create subject
 *     tags: [Subjects]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/SubjectInput'
 *     responses:
 *       201:
 *         description: Subject created
 */
router.get("/subjects", master.getSubjects);
router.post("/subjects", master.createSubject);

/**
 * @swagger
 * /api/master-data/subjects/{id}:
 *   put:
 *     summary: Update subject
 *     tags: [Subjects]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Subject updated
 */
router.put("/subjects/:id", master.updateSubject);
router.delete("/subjects/:id", master.deleteSubject);
// ========================================
// DYNAMIC SUBJECT TYPES
// ========================================

/**
 * @swagger
 * /api/master-data/subject-types:
 *   get:
 *     summary: Get active Subject Types
 *     tags: [Subject Types]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Subject Types retrieved
 *   post:
 *     summary: Create a Subject Type
 *     tags: [Subject Types]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/SubjectTypeInput'
 *     responses:
 *       201:
 *         description: Subject Type created
 *       400:
 *         description: Invalid Subject Type
 *       409:
 *         description: Subject Type already exists
 */
router.get(
    "/subject-types",
    master.getSubjectTypes
);

router.post(
    "/subject-types",
    master.createSubjectType
);

module.exports = router;
