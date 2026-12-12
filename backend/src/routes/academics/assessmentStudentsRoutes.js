
const express = require("express");
const { QueryTypes } = require("sequelize");

const { verifyToken, allowRoles } = require("../../middleware/authMiddleware");
const { Student } = require("../../models/students");

const router = express.Router();
const db = Student.sequelize;

router.use(verifyToken, allowRoles("admin"));

// GET /api/academics/admin/assessments/:id/students
router.get("/admin/assessments/:id/students", async (req, res, next) => {
  try {
    const assessmentId = Number(req.params.id);

    if (!Number.isSafeInteger(assessmentId) || assessmentId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid assessment ID",
      });
    }

    const [admin] = await db.query(
      `SELECT id, college_id
       FROM users
       WHERE id = :userId
         AND role = 'admin'
         AND status = 'active'
         AND is_active = 1
       LIMIT 1`,
      {
        replacements: { userId: req.user.id },
        type: QueryTypes.SELECT,
      }
    );

    if (!admin?.college_id) {
      return res.status(403).json({
        success: false,
        message: "Active admin college account required",
      });
    }

    const [assessment] = await db.query(
      `SELECT
          ea.id,
          ea.program_id,
          ea.regulation_id,
          ea.academic_session_id,
          ea.semester_id,
          ea.subject_id,
          ea.exam_type_id,
          ea.assessment_name,
          ea.maximum_marks,
          ea.minimum_pass_marks,
          ea.publication_status,
          sub.subject_name,
          et.exam_name,
          sem.semester_name
       FROM exam_assessments ea
       INNER JOIN degree_programs dp
         ON dp.id = ea.program_id
         AND dp.college_id = :collegeId
       INNER JOIN academic_regulations ar
         ON ar.id = ea.regulation_id
         AND ar.college_id = :collegeId
       INNER JOIN academic_sessions acs
         ON acs.id = ea.academic_session_id
         AND acs.college_id = :collegeId
       INNER JOIN semesters sem
         ON sem.id = ea.semester_id
         AND sem.program_id = ea.program_id
       INNER JOIN subjects sub
         ON sub.id = ea.subject_id
         AND sub.semester_id = ea.semester_id
       INNER JOIN exam_types et
         ON et.id = ea.exam_type_id
         AND et.college_id = :collegeId
       WHERE ea.id = :assessmentId
         AND ea.college_id = :collegeId
         AND ea.is_active = 1
       LIMIT 1`,
      {
        replacements: {
          assessmentId,
          collegeId: admin.college_id,
        },
        type: QueryTypes.SELECT,
      }
    );

    if (!assessment) {
      return res.status(404).json({
        success: false,
        message: "Assessment not found",
      });
    }

    const students = await db.query(
      `SELECT
          s.id AS student_id,
          s.first_name,
          s.last_name,
          s.roll_number,
          s.registration_number,
          sah.enrollment_status,
          sam.id AS mark_id,
          sam.marks_obtained,
          sam.result_status,
          sam.remarks
       FROM student_academic_history sah
       INNER JOIN students s
         ON s.id = sah.student_id
         AND s.college_id = :collegeId
         AND s.program_id = sah.program_id
         AND s.is_active = 1
         AND s.status = 'ACTIVE'
       LEFT JOIN student_assessment_marks sam
         ON sam.student_id = s.id
         AND sam.assessment_id = :assessmentId
       WHERE sah.program_id = :programId
         AND sah.regulation_id = :regulationId
         AND sah.academic_session_id = :sessionId
         AND sah.semester_id = :semesterId
         AND sah.enrollment_status = 'ENROLLED'
       ORDER BY s.roll_number, s.id`,
      {
        replacements: {
          collegeId: admin.college_id,
          assessmentId,
          programId: assessment.program_id,
          regulationId: assessment.regulation_id,
          sessionId: assessment.academic_session_id,
          semesterId: assessment.semester_id,
        },
        type: QueryTypes.SELECT,
      }
    );

    return res.json({
      success: true,
      data: {
        assessment,
        students,
      },
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
