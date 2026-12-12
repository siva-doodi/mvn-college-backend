const express = require("express");

const {
  QueryTypes,
  Transaction,
} = require("sequelize");

const {
  verifyToken,
  allowRoles,
} = require("../../middleware/authMiddleware");

const { Student } = require("../../models/students");

const router = express.Router();
const db = Student.sequelize;

router.use(verifyToken);
router.use(allowRoles("admin"));

// ==========================================
// HELPERS
// ==========================================

const validId = (value) =>
  Number.isSafeInteger(Number(value)) &&
  Number(value) > 0;

const select = (
  sql,
  replacements = {},
  transaction
) =>
  db.query(sql, {
    replacements,
    type: QueryTypes.SELECT,
    ...(transaction ? { transaction } : {}),
  });

const fail = (res, status, message) =>
  res.status(status).json({
    success: false,
    message,
  });

function createError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function getAdminId(req) {
  return (
    req.user?.id ||
    req.user?.userId ||
    req.user?.user_id ||
    req.user?.sub
  );
}

async function getAdminCollege(req) {
  const adminId = getAdminId(req);

  if (!validId(adminId)) return null;

  const rows = await select(
    `SELECT college_id
     FROM users
     WHERE id = :userId
       AND role = 'admin'
       AND status = 'active'
       AND is_active = 1
     LIMIT 1`,
    {
      userId: adminId,
    }
  );

  return rows[0]?.college_id || null;
}

// ==========================================
// GET STUDENTS FOR ENROLLMENT MANAGEMENT
// ==========================================

router.get("/students", async (req, res, next) => {
  try {
    const collegeId = await getAdminCollege(req);

    if (!collegeId) {
      return fail(
        res,
        403,
        "Admin college not assigned"
      );
    }

    const {
      program_id,
      semester_id,
      academic_session_id,
      section_id,
      year,
    } = req.query;

    if (!validId(program_id)) {
      return fail(
        res,
        400,
        "Valid program ID required"
      );
    }

    const optionalFilters = {
      semester_id,
      academic_session_id,
      section_id,
      year,
    };

    for (const [key, value] of Object.entries(
      optionalFilters
    )) {
      if (
        value !== undefined &&
        value !== "" &&
        !validId(value)
      ) {
        return fail(res, 400, `Invalid ${key}`);
      }
    }

    const programs = await select(
      `SELECT id
       FROM degree_programs
       WHERE id = :programId
         AND college_id = :collegeId
         AND is_active = 1
       LIMIT 1`,
      {
        programId: Number(program_id),
        collegeId,
      }
    );

    if (!programs.length) {
      return fail(res, 404, "Program not found");
    }

    const students = await select(
      `SELECT
         s.id AS student_id,
         s.first_name,
         s.last_name,
         s.roll_number,
         s.registration_number,
         s.current_year,
         s.current_semester,
         s.program_id,
         s.regulation_id,
         s.academic_session_id,
         s.section_id,

         sec.section_name,
         p.program_name,
         sess.session_name,
         reg.regulation_code,

         h.id AS history_id,
         h.semester_id,
         h.enrollment_status,
         h.promotion_status,

         sem.semester_name,

         next_sem.id AS next_semester_id,
         next_sem.semester_number AS next_semester_number,
         next_sem.semester_name AS next_semester_name,
         next_sem.year_number AS next_year_number,

         CASE
           WHEN h.id IS NOT NULL
             AND h.enrollment_status = 'ENROLLED'
             AND h.promotion_status = 'PENDING'
             AND next_sem.id IS NOT NULL
             AND EXISTS (
               SELECT 1
               FROM program_regulations pr
               INNER JOIN academic_regulations ar
                 ON ar.id = pr.regulation_id
               INNER JOIN academic_sessions ac
                 ON ac.id = pr.academic_session_id
               WHERE pr.program_id = s.program_id
                 AND pr.regulation_id = s.regulation_id
                 AND pr.academic_session_id =
                     s.academic_session_id
                 AND pr.is_active = 1
                 AND ar.college_id = s.college_id
                 AND ac.college_id = s.college_id
             )
             AND NOT EXISTS (
               SELECT 1
               FROM student_academic_history nh
               WHERE nh.student_id = s.id
                 AND nh.academic_session_id =
                     s.academic_session_id
                 AND nh.semester_id = next_sem.id
             )
           THEN 1
           ELSE 0
         END AS can_promote

       FROM students s

       INNER JOIN degree_programs p
         ON p.id = s.program_id
        AND p.college_id = s.college_id

       LEFT JOIN academic_sessions sess
         ON sess.id = s.academic_session_id
        AND sess.college_id = s.college_id

       LEFT JOIN academic_regulations reg
         ON reg.id = s.regulation_id
        AND reg.college_id = s.college_id

       LEFT JOIN student_sections sec
         ON sec.id = s.section_id
        AND sec.college_id = s.college_id
        AND sec.program_id = s.program_id

       LEFT JOIN semesters sem
         ON sem.program_id = s.program_id
        AND sem.semester_number = s.current_semester
        AND sem.is_active = 1

       LEFT JOIN semesters next_sem
         ON next_sem.program_id = s.program_id
        AND next_sem.semester_number =
            s.current_semester + 1
        AND next_sem.is_active = 1

       LEFT JOIN student_academic_history h
         ON h.student_id = s.id
        AND h.program_id = s.program_id
        AND h.regulation_id = s.regulation_id
        AND h.academic_session_id =
            s.academic_session_id
        AND h.semester_id = sem.id

       WHERE s.college_id = :collegeId
         AND s.program_id = :programId
         AND s.is_active = 1
         AND s.status = 'ACTIVE'

         AND (
           :semesterId IS NULL
           OR sem.id = :semesterId
         )

         AND (
           :sessionId IS NULL
           OR s.academic_session_id = :sessionId
         )

         AND (
           :sectionId IS NULL
           OR s.section_id = :sectionId
         )

         AND (
           :yearNumber IS NULL
           OR s.current_year = :yearNumber
         )

       ORDER BY s.roll_number, s.id`,
      {
        collegeId,
        programId: Number(program_id),

        semesterId: semester_id
          ? Number(semester_id)
          : null,

        sessionId: academic_session_id
          ? Number(academic_session_id)
          : null,

        sectionId: section_id
          ? Number(section_id)
          : null,

        yearNumber: year ? Number(year) : null,
      }
    );

    return res.json({
      success: true,
      data: students,
    });
  } catch (error) {
    next(error);
  }
});

// ==========================================
// COMMON STUDENT PROMOTION FUNCTION
// ==========================================

async function promoteStudent({
  studentId,
  collegeId,
  adminId,
  expectedHistoryId,
  expectedSemester,
  transaction,
}) {
  // Lock student to prevent concurrent promotion.

  const students = await select(
    `SELECT *
     FROM students
     WHERE id = :studentId
       AND college_id = :collegeId
       AND is_active = 1
       AND status = 'ACTIVE'
     FOR UPDATE`,
    {
      studentId,
      collegeId,
    },
    transaction
  );

  const student = students[0];

  if (!student) {
    throw createError(
      "Active student not found",
      404
    );
  }

  const studentName =
    `${student.first_name} ${student.last_name}`;

  if (
    Number(student.current_semester) !==
    Number(expectedSemester)
  ) {
    throw createError(
      `${studentName}: Academic position has changed. Refresh and try again.`,
      409
    );
  }

  if (
    !validId(student.program_id) ||
    !validId(student.regulation_id) ||
    !validId(student.academic_session_id) ||
    !validId(student.current_semester)
  ) {
    throw createError(
      `${studentName}: Academic configuration is incomplete`
    );
  }

  // ========================================
  // CURRENT SEMESTER
  // ========================================

  const currentSemesters = await select(
    `SELECT
       sem.id,
       sem.semester_number,
       sem.year_number
     FROM semesters sem
     INNER JOIN degree_programs p
       ON p.id = sem.program_id
     WHERE p.id = :programId
       AND p.college_id = :collegeId
       AND p.is_active = 1
       AND sem.semester_number = :semesterNumber
       AND sem.is_active = 1
     LIMIT 1`,
    {
      programId: student.program_id,
      collegeId,
      semesterNumber: student.current_semester,
    },
    transaction
  );

  const current = currentSemesters[0];

  if (!current) {
    throw createError(
      `${studentName}: Current semester configuration not found`
    );
  }

  // ========================================
  // CURRENT ENROLLMENT
  // ========================================

  const historyRows = await select(
    `SELECT *
     FROM student_academic_history
     WHERE student_id = :studentId
       AND program_id = :programId
       AND regulation_id = :regulationId
       AND academic_session_id = :sessionId
       AND semester_id = :semesterId
     LIMIT 1
     FOR UPDATE`,
    {
      studentId,
      programId: student.program_id,
      regulationId: student.regulation_id,
      sessionId: student.academic_session_id,
      semesterId: current.id,
    },
    transaction
  );

  const history = historyRows[0];

  if (!history) {
    throw createError(
      `${studentName}: Current enrollment record is missing`,
      409
    );
  }

  if (
    Number(history.id) !== Number(expectedHistoryId)
  ) {
    throw createError(
      `${studentName}: Enrollment has changed. Refresh and try again.`,
      409
    );
  }

  if (history.enrollment_status !== "ENROLLED") {
    throw createError(
      `${studentName}: Only enrolled students can be promoted`,
      409
    );
  }

  if (history.promotion_status !== "PENDING") {
    throw createError(
      `${studentName}: Promotion has already been processed`,
      409
    );
  }

  // ========================================
  // NEXT SEMESTER
  // ========================================

  const nextNumber =
    Number(current.semester_number) + 1;

  const nextSemesters = await select(
    `SELECT
       id,
       semester_number,
       year_number,
       semester_name
     FROM semesters
     WHERE program_id = :programId
       AND semester_number = :nextNumber
       AND is_active = 1
     LIMIT 1`,
    {
      programId: student.program_id,
      nextNumber,
    },
    transaction
  );

  const next = nextSemesters[0];

  if (!next) {
    throw createError(
      `${studentName}: Next semester is unavailable. Final-semester completion requires graduation processing.`,
      409
    );
  }

  // ========================================
  // DUPLICATE ENROLLMENT PREVENTION
  // ========================================

  const existingNext = await select(
    `SELECT id
     FROM student_academic_history
     WHERE student_id = :studentId
       AND academic_session_id = :sessionId
       AND semester_id = :semesterId
     LIMIT 1`,
    {
      studentId,
      sessionId: student.academic_session_id,
      semesterId: next.id,
    },
    transaction
  );

  if (existingNext.length) {
    throw createError(
      `${studentName}: Next semester enrollment already exists`,
      409
    );
  }

  // ========================================
  // VALIDATE ACADEMIC CONFIGURATION
  // ========================================

  const validConfiguration = await select(
    `SELECT pr.id
     FROM program_regulations pr

     INNER JOIN degree_programs p
       ON p.id = pr.program_id

     INNER JOIN academic_regulations r
       ON r.id = pr.regulation_id

     INNER JOIN academic_sessions sess
       ON sess.id = pr.academic_session_id

     WHERE pr.program_id = :programId
       AND pr.regulation_id = :regulationId
       AND pr.academic_session_id = :sessionId
       AND pr.is_active = 1
       AND p.college_id = :collegeId
       AND r.college_id = :collegeId
       AND sess.college_id = :collegeId
     LIMIT 1`,
    {
      programId: student.program_id,
      regulationId: student.regulation_id,
      sessionId: student.academic_session_id,
      collegeId,
    },
    transaction
  );

  if (!validConfiguration.length) {
    throw createError(
      `${studentName}: Program, regulation and session are not linked`,
      409
    );
  }

  // ========================================
  // COMPLETE PREVIOUS SEMESTER
  // ========================================

  await db.query(
    `UPDATE student_academic_history
     SET enrollment_status = 'COMPLETED',
         promotion_status = 'PROMOTED',
         completed_at = NOW(),
         approved_by_id = :adminId,
         updated_at = NOW()
     WHERE id = :historyId`,
    {
      replacements: {
        historyId: history.id,
        adminId,
      },
      transaction,
    }
  );

  // ========================================
  // CREATE NEXT SEMESTER ENROLLMENT
  // ========================================

  await db.query(
    `INSERT INTO student_academic_history
     (
       student_id,
       program_id,
       regulation_id,
       academic_session_id,
       semester_id,
       section_id,
       enrollment_status,
       promotion_status,
       enrolled_at,
       approved_by_id,
       created_at,
       updated_at
     )
     VALUES
     (
       :studentId,
       :programId,
       :regulationId,
       :sessionId,
       :semesterId,
       :sectionId,
       'ENROLLED',
       'PENDING',
       NOW(),
       :adminId,
       NOW(),
       NOW()
     )`,
    {
      replacements: {
        studentId,
        programId: student.program_id,
        regulationId: student.regulation_id,
        sessionId: student.academic_session_id,
        semesterId: next.id,
        sectionId: student.section_id || null,
        adminId,
      },
      transaction,
    }
  );

  // ========================================
  // UPDATE CURRENT ACADEMIC POSITION
  // ========================================

  await db.query(
    `UPDATE students
     SET current_year = :yearNumber,
         current_semester = :semesterNumber,
         updated_at = NOW()
     WHERE id = :studentId
       AND college_id = :collegeId`,
    {
      replacements: {
        yearNumber: next.year_number,
        semesterNumber: next.semester_number,
        studentId,
        collegeId,
      },
      transaction,
    }
  );

  return {
    student_id: Number(studentId),
    student_name: studentName,

    previous_year: Number(current.year_number),

    previous_semester: Number(
      current.semester_number
    ),

    current_year: Number(next.year_number),

    current_semester: Number(
      next.semester_number
    ),

    semester_name: next.semester_name,
  };
}

// ==========================================
// VALIDATE PROMOTION REQUEST
// ==========================================

function validatePromotionItem(item) {
  if (
    !item ||
    !validId(item.student_id) ||
    !validId(item.history_id) ||
    !validId(item.current_semester)
  ) {
    throw createError(
      "Student ID, history ID and current semester are required."
    );
  }

  return {
    student_id: Number(item.student_id),
    history_id: Number(item.history_id),
    current_semester: Number(
      item.current_semester
    ),
  };
}

// ==========================================
// BULK PROMOTION
// POST /admin/enrollment/students/bulk-promote
// ==========================================

router.post(
  "/students/bulk-promote",
  async (req, res, next) => {
    let transaction;

    try {
      const collegeId = await getAdminCollege(req);
      const adminId = getAdminId(req);

      if (!collegeId) {
        return fail(
          res,
          403,
          "Admin college not assigned"
        );
      }

      const items = req.body?.students;

      if (
        !Array.isArray(items) ||
        items.length === 0
      ) {
        return fail(
          res,
          400,
          "Select at least one student"
        );
      }

      if (items.length > 500) {
        return fail(
          res,
          400,
          "Maximum 500 students per promotion batch"
        );
      }

      const students = items.map(
        validatePromotionItem
      );

      const uniqueIds = new Set(
        students.map((item) => item.student_id)
      );

      if (uniqueIds.size !== students.length) {
        return fail(
          res,
          400,
          "Duplicate students in promotion request"
        );
      }

      // Consistent lock order reduces deadlock risk.

      students.sort(
        (a, b) => a.student_id - b.student_id
      );

      transaction = await db.transaction({
        isolationLevel:
          Transaction.ISOLATION_LEVELS.READ_COMMITTED,
      });

      const promotedStudents = [];

      for (const item of students) {
        const result = await promoteStudent({
          studentId: item.student_id,
          expectedHistoryId: item.history_id,
          expectedSemester: item.current_semester,
          collegeId,
          adminId,
          transaction,
        });

        promotedStudents.push(result);
      }

      await transaction.commit();
      transaction = null;

      return res.json({
        success: true,

        message:
          `${promotedStudents.length} students promoted successfully`,

        data: {
          total: students.length,
          promoted: promotedStudents.length,
          students: promotedStudents,
        },
      });
    } catch (error) {
      if (transaction && !transaction.finished) {
        await transaction.rollback();
      }

      if (error.statusCode) {
        return fail(
          res,
          error.statusCode,
          `${error.message}. No students were promoted in this batch.`
        );
      }

      next(error);
    }
  }
);

// ==========================================
// INDIVIDUAL PROMOTION
// ==========================================

router.post(
  "/students/:studentId/promote",
  async (req, res, next) => {
    let transaction;

    try {
      const collegeId = await getAdminCollege(req);
      const adminId = getAdminId(req);

      if (!collegeId) {
        return fail(
          res,
          403,
          "Admin college not assigned"
        );
      }

      const item = validatePromotionItem({
        student_id: req.params.studentId,
        history_id: req.body?.history_id,
        current_semester:
          req.body?.current_semester,
      });

      transaction = await db.transaction({
        isolationLevel:
          Transaction.ISOLATION_LEVELS.READ_COMMITTED,
      });

      const result = await promoteStudent({
        studentId: item.student_id,
        expectedHistoryId: item.history_id,
        expectedSemester: item.current_semester,
        collegeId,
        adminId,
        transaction,
      });

      await transaction.commit();
      transaction = null;

      return res.json({
        success: true,
        message: "Student promoted successfully",
        data: result,
      });
    } catch (error) {
      if (transaction && !transaction.finished) {
        await transaction.rollback();
      }

      if (error.statusCode) {
        return fail(
          res,
          error.statusCode,
          error.message
        );
      }

      next(error);
    }
  }
);

module.exports = router;