const express = require("express");
const { QueryTypes } = require("sequelize");

const {
  verifyToken,
  allowRoles,
} = require("../../middleware/authMiddleware");

const { Student } = require("../../models/students");

const router = express.Router();
const db = Student.sequelize;

router.use(verifyToken);

const adminOnly = allowRoles("admin");
const studentOnly = allowRoles("student");

const query = (sql, replacements = {}, transaction) =>
  db.query(sql, {
    replacements,
    type: QueryTypes.SELECT,
    ...(transaction ? { transaction } : {}),
  });

const execute = (sql, replacements = {}, transaction) =>
  db.query(sql, {
    replacements,
    ...(transaction ? { transaction } : {}),
  });

const fail = (res, status, message) =>
  res.status(status).json({
    success: false,
    message,
  });

const validId = (value) =>
  Number.isSafeInteger(Number(value)) && Number(value) > 0;

const validText = (value, max = 150) =>
  typeof value === "string" &&
  value.trim().length > 0 &&
  value.trim().length <= max;

const validMarks = (value, maximum) =>
  value !== null &&
  value !== "" &&
  Number.isFinite(Number(value)) &&
  Number(value) >= 0 &&
  Number(value) <= Number(maximum);

const handler = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (error) {
    next(error);
  }
};

async function getAdminCollege(req) {
  const rows = await query(
    `SELECT college_id
     FROM users
     WHERE id = :userId
       AND role = 'admin'
       AND status = 'active'
       AND is_active = 1
     LIMIT 1`,
    { userId: req.user.id }
  );

  return rows[0]?.college_id || null;
}

async function getStudent(req) {
  const rows = await query(
    `SELECT s.*, u.name, u.email, u.profile_image
     FROM students s
     INNER JOIN users u ON u.id = s.user_id
     WHERE s.user_id = :userId
       AND u.role = 'student'
       AND u.status = 'active'
       AND u.is_active = 1
       AND s.is_active = 1
       AND s.status = 'ACTIVE'
     LIMIT 1`,
    { userId: req.user.id }
  );

  return rows[0] || null;
}

// ==========================================
// ADMIN: ACADEMIC MASTER DATA
// ==========================================

router.get(
  "/admin/master-data",
  adminOnly,
  handler(async (req, res) => {
    const collegeId = await getAdminCollege(req);

    if (!collegeId) {
      return fail(res, 403, "Admin college not assigned");
    }

    const [
      departments,
      programs,
      sessions,
      regulations,
      examTypes,
      sections,
      semesters,
      subjects,
      programRegulations,
    ] = await Promise.all([
      query(
        `SELECT id, name, department_code, is_active
         FROM departments
         WHERE college_id = :collegeId
         ORDER BY name`,
        { collegeId }
      ),

      query(
        `SELECT * FROM degree_programs
         WHERE college_id = :collegeId
         ORDER BY program_name`,
        { collegeId }
      ),

      query(
        `SELECT * FROM academic_sessions
         WHERE college_id = :collegeId
         ORDER BY start_date DESC`,
        { collegeId }
      ),

      query(
        `SELECT * FROM academic_regulations
         WHERE college_id = :collegeId
         ORDER BY id DESC`,
        { collegeId }
      ),

      query(
        `SELECT * FROM exam_types
         WHERE college_id = :collegeId
         ORDER BY display_order, id`,
        { collegeId }
      ),

      query(
        `SELECT * FROM student_sections
         WHERE college_id = :collegeId
         ORDER BY section_name`,
        { collegeId }
      ),

      query(
        `SELECT sem.*
         FROM semesters sem
         INNER JOIN degree_programs p
           ON p.id = sem.program_id
         WHERE p.college_id = :collegeId
         ORDER BY sem.year_number, sem.semester_number`,
        { collegeId }
      ),

      query(
        `SELECT sub.*
         FROM subjects sub
         INNER JOIN semesters sem
           ON sem.id = sub.semester_id
         INNER JOIN degree_programs p
           ON p.id = sem.program_id
         WHERE p.college_id = :collegeId
         ORDER BY sub.subject_name`,
        { collegeId }
      ),

      query(
        `SELECT pr.*
         FROM program_regulations pr
         INNER JOIN degree_programs p
           ON p.id = pr.program_id
         INNER JOIN academic_regulations r
           ON r.id = pr.regulation_id
         INNER JOIN academic_sessions sess
           ON sess.id = pr.academic_session_id
         WHERE p.college_id = :collegeId
           AND r.college_id = :collegeId
           AND sess.college_id = :collegeId
         ORDER BY pr.id`,
        { collegeId }
      ),
    ]);

    return res.json({
      success: true,
      data: {
        departments,
        programs,
        sessions,
        regulations,
        examTypes,
        sections,
        semesters,
        subjects,
        programRegulations,
      },
    });
  })
);

// ==========================================
// ADMIN: CREATE REGULATION
// ==========================================

router.post(
  "/admin/regulations",
  adminOnly,
  handler(async (req, res) => {
    const collegeId = await getAdminCollege(req);

    if (!collegeId) {
      return fail(res, 403, "Admin college not assigned");
    }

    const {
      regulation_code,
      regulation_name,
      description,
      effective_from,
    } = req.body;

    if (
      !validText(regulation_code, 50) ||
      !validText(regulation_name)
    ) {
      return fail(res, 400, "Valid regulation code and name required");
    }

    const existing = await query(
      `SELECT id FROM academic_regulations
       WHERE college_id = :collegeId
         AND regulation_code = :code
       LIMIT 1`,
      {
        collegeId,
        code: regulation_code.trim(),
      }
    );

    if (existing.length) {
      return fail(res, 409, "Regulation code already exists");
    }

    await execute(
      `INSERT INTO academic_regulations
       (
         college_id,
         regulation_code,
         regulation_name,
         description,
         effective_from
       )
       VALUES
       (
         :collegeId,
         :code,
         :name,
         :description,
         :effectiveFrom
       )`,
      {
        collegeId,
        code: regulation_code.trim(),
        name: regulation_name.trim(),
        description: description || null,
        effectiveFrom: effective_from || null,
      }
    );

    res.status(201).json({
      success: true,
      message: "Regulation created successfully",
    });
  })
);

// ==========================================
// ADMIN: CREATE EXAM TYPE
// ==========================================

router.post(
  "/admin/exam-types",
  adminOnly,
  handler(async (req, res) => {
    const collegeId = await getAdminCollege(req);

    if (!collegeId) {
      return fail(res, 403, "Admin college not assigned");
    }

    const {
      exam_name,
      exam_code,
      description,
      display_order,
    } = req.body;

    if (
      !validText(exam_name) ||
      !validText(exam_code, 50)
    ) {
      return fail(res, 400, "Exam name and code are required");
    }

    const order = Number(display_order ?? 0);

    if (!Number.isSafeInteger(order) || order < 0) {
      return fail(res, 400, "Invalid display order");
    }

    const existing = await query(
      `SELECT id FROM exam_types
       WHERE college_id = :collegeId
         AND exam_code = :code
       LIMIT 1`,
      {
        collegeId,
        code: exam_code.trim(),
      }
    );

    if (existing.length) {
      return fail(res, 409, "Exam code already exists");
    }

    await execute(
      `INSERT INTO exam_types
       (
         college_id,
         exam_name,
         exam_code,
         description,
         display_order
       )
       VALUES
       (
         :collegeId,
         :name,
         :code,
         :description,
         :displayOrder
       )`,
      {
        collegeId,
        name: exam_name.trim(),
        code: exam_code.trim(),
        description: description || null,
        displayOrder: order,
      }
    );

    res.status(201).json({
      success: true,
      message: "Examination type created successfully",
    });
  })
);

// ==========================================
// ADMIN: CREATE CLASSROOM SECTION
// ==========================================

router.post(
  "/admin/sections",
  adminOnly,
  handler(async (req, res) => {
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
      section_name,
      description,
    } = req.body || {};

    if (
      !validId(program_id) ||
      !validText(section_name, 100)
    ) {
      return fail(
        res,
        400,
        "Valid degree program and section name are required"
      );
    }

    if (
      description != null &&
      (
        typeof description !== "string" ||
        description.trim().length > 500
      )
    ) {
      return fail(
        res,
        400,
        "Description must not exceed 500 characters"
      );
    }

    const params = {
      collegeId: Number(collegeId),
      programId: Number(program_id),
      sectionName: section_name.trim(),
      description: description?.trim() || null,
    };

    try {
      const result = await db.transaction(
        async (transaction) => {

          // Lock the program to serialize section creation.

          const programs = await query(
            `SELECT id
             FROM degree_programs
             WHERE id = :programId
               AND college_id = :collegeId
               AND is_active = 1
             LIMIT 1
             FOR UPDATE`,
            params,
            transaction
          );

          if (!programs.length) {
            return {
              status: 404,
              message: "Active degree program not found",
            };
          }

          // Prevent duplicate section names.

          const existing = await query(
            `SELECT id
             FROM student_sections
             WHERE college_id = :collegeId
               AND program_id = :programId
               AND LOWER(TRIM(section_name)) =
                   LOWER(:sectionName)
             LIMIT 1`,
            params,
            transaction
          );

          if (existing.length) {
            return {
              status: 409,
              message: "Section already exists for this degree program",
            };
          }

          await execute(
            `INSERT INTO student_sections
             (
               college_id,
               program_id,
               section_name,
               description,
               is_active
             )
             VALUES
             (
               :collegeId,
               :programId,
               :sectionName,
               :description,
               1
             )`,
            params,
            transaction
          );

          return {
            status: 201,
            message: "Section created successfully",
          };
        }
      );

      if (result.status !== 201) {
        return fail(
          res,
          result.status,
          result.message
        );
      }

      return res.status(201).json({
        success: true,
        message: result.message,
      });

    } catch (error) {
      if (
        error.name === "SequelizeUniqueConstraintError" ||
        error.original?.code === "ER_DUP_ENTRY"
      ) {
        return fail(
          res,
          409,
          "Section already exists for this degree program"
        );
      }

      throw error;
    }
  })
);

// ==========================================
// ADMIN: UPDATE CLASSROOM SECTION
// ==========================================

router.put(
  "/admin/sections/:id",
  adminOnly,
  handler(async (req, res) => {
    const collegeId = await getAdminCollege(req);

    if (!collegeId) {
      return fail(
        res,
        403,
        "Admin college not assigned"
      );
    }

    const { id } = req.params;

    const {
      program_id,
      section_name,
      description,
    } = req.body || {};

    if (
      !validId(id) ||
      !validText(section_name, 100)
    ) {
      return fail(
        res,
        400,
        "Valid section ID and section name are required"
      );
    }

    if (
      description != null &&
      (
        typeof description !== "string" ||
        description.trim().length > 500
      )
    ) {
      return fail(
        res,
        400,
        "Description must not exceed 500 characters"
      );
    }

    const params = {
      id: Number(id),
      collegeId: Number(collegeId),
      sectionName: section_name.trim(),
      description: description?.trim() || null,
    };

    try {
      const result = await db.transaction(
        async (transaction) => {

          // Identify the existing program.

          const existing = await query(
            `SELECT id, program_id
             FROM student_sections
             WHERE id = :id
               AND college_id = :collegeId
             LIMIT 1`,
            params,
            transaction
          );

          if (!existing.length) {
            return {
              status: 404,
              message: "Section not found",
            };
          }

          const programId = Number(
            existing[0].program_id
          );

          // Prevent moving existing sections between programs.

          if (
            program_id !== undefined &&
            Number(program_id) !== programId
          ) {
            return {
              status: 400,
              message: "The degree program of an existing section cannot be changed",
            };
          }

          const updateParams = {
            ...params,
            programId,
          };

          // Use the same lock order as section creation.

          const programs = await query(
            `SELECT id
             FROM degree_programs
             WHERE id = :programId
               AND college_id = :collegeId
             LIMIT 1
             FOR UPDATE`,
            updateParams,
            transaction
          );

          if (!programs.length) {
            return {
              status: 404,
              message: "Degree program not found",
            };
          }

          const lockedSections = await query(
            `SELECT id, section_name
             FROM student_sections
             WHERE id = :id
               AND college_id = :collegeId
               AND program_id = :programId
             LIMIT 1
             FOR UPDATE`,
            updateParams,
            transaction
          );

          if (!lockedSections.length) {
            return {
              status: 404,
              message: "Section not found",
            };
          }

          // Prevent duplicate section names.

          const duplicates = await query(
            `SELECT id
             FROM student_sections
             WHERE college_id = :collegeId
               AND program_id = :programId
               AND id <> :id
               AND LOWER(TRIM(section_name)) =
                   LOWER(:sectionName)
             LIMIT 1
             FOR UPDATE`,
            updateParams,
            transaction
          );

          if (duplicates.length) {
            return {
              status: 409,
              message: "Another section with this name already exists",
            };
          }

          // Preserve historical section names once used.

          if (
            lockedSections[0].section_name !==
            updateParams.sectionName
          ) {
            const references = await query(
              `SELECT
                 (
                   SELECT COUNT(*)
                   FROM students
                   WHERE college_id = :collegeId
                     AND section_id = :id
                 ) AS student_count,

                 (
                   SELECT COUNT(*)
                   FROM student_academic_history h
                   INNER JOIN students s
                     ON s.id = h.student_id
                   WHERE s.college_id = :collegeId
                     AND h.section_id = :id
                 ) AS history_count`,
              updateParams,
              transaction
            );

            if (
              Number(references[0]?.student_count || 0) > 0 ||
              Number(references[0]?.history_count || 0) > 0
            ) {
              return {
                status: 409,
                message: "This section is already used in student records. You can edit its description, but its name must be preserved.",
              };
            }
          }

          await execute(
            `UPDATE student_sections
             SET section_name = :sectionName,
                 description = :description
             WHERE id = :id
               AND college_id = :collegeId
               AND program_id = :programId`,
            updateParams,
            transaction
          );

          return {
            status: 200,
            message: "Section updated successfully",
          };
        }
      );

      if (result.status !== 200) {
        return fail(
          res,
          result.status,
          result.message
        );
      }

      return res.json({
        success: true,
        message: result.message,
      });

    } catch (error) {
      if (
        error.name === "SequelizeUniqueConstraintError" ||
        error.original?.code === "ER_DUP_ENTRY"
      ) {
        return fail(
          res,
          409,
          "Another section with this name already exists"
        );
      }

      throw error;
    }
  })
);

// ==========================================
// ADMIN: ACTIVATE / DEACTIVATE SECTION
// ==========================================

router.patch(
  "/admin/sections/:id/status",
  adminOnly,
  handler(async (req, res) => {
    const collegeId = await getAdminCollege(req);

    if (!collegeId) {
      return fail(
        res,
        403,
        "Admin college not assigned"
      );
    }

    const { id } = req.params;
    const { is_active } = req.body || {};

    if (!validId(id)) {
      return fail(
        res,
        400,
        "Invalid section ID"
      );
    }

    if (
      ![0, 1, "0", "1", true, false].includes(
        is_active
      )
    ) {
      return fail(
        res,
        400,
        "Invalid section status"
      );
    }

    const nextStatus = Number(is_active);

    const params = {
      id: Number(id),
      collegeId: Number(collegeId),
      nextStatus,
    };

    const result = await db.transaction(
      async (transaction) => {

        const sections = await query(
          `SELECT id, program_id, is_active
           FROM student_sections
           WHERE id = :id
             AND college_id = :collegeId
           LIMIT 1
           FOR UPDATE`,
          params,
          transaction
        );

        if (!sections.length) {
          return {
            status: 404,
            message: "Section not found",
          };
        }

        const section = sections[0];

        if (Number(section.is_active) === nextStatus) {
          return {
            status: 200,
            message: "Section status is already configured",
          };
        }

        // ======================================
        // PREVENT UNSAFE DEACTIVATION
        // ======================================

        if (nextStatus === 0) {
          const assignedStudents = await query(
            `SELECT COUNT(*) AS total
             FROM students
             WHERE college_id = :collegeId
               AND section_id = :id
               AND is_active = 1
               AND status = 'ACTIVE'`,
            params,
            transaction
          );

          const activeEnrollments = await query(
            `SELECT COUNT(*) AS total
             FROM student_academic_history h
             INNER JOIN students s
               ON s.id = h.student_id
             WHERE s.college_id = :collegeId
               AND h.section_id = :id
               AND h.enrollment_status = 'ENROLLED'
               AND s.is_active = 1
               AND s.status = 'ACTIVE'`,
            params,
            transaction
          );

          const totalStudents = Number(
            assignedStudents[0]?.total || 0
          );

          const totalEnrollments = Number(
            activeEnrollments[0]?.total || 0
          );

          if (
            totalStudents > 0 ||
            totalEnrollments > 0
          ) {
            return {
              status: 409,
              message:
                "This section has active student assignments. Reassign those students before deactivating the section.",
            };
          }
        }

        // ======================================
        // VALIDATE PROGRAM BEFORE ACTIVATION
        // ======================================

        if (nextStatus === 1) {
          const programs = await query(
            `SELECT id
             FROM degree_programs
             WHERE id = :programId
               AND college_id = :collegeId
               AND is_active = 1
             LIMIT 1`,
            {
              collegeId,
              programId: section.program_id,
            },
            transaction
          );

          if (!programs.length) {
            return {
              status: 409,
              message:
                "Activate the associated degree program before activating this section",
            };
          }
        }

        // Update status without deleting records.

        await execute(
          `UPDATE student_sections
           SET is_active = :nextStatus
           WHERE id = :id
             AND college_id = :collegeId`,
          params,
          transaction
        );

        return {
          status: 200,
          message:
            nextStatus === 1
              ? "Section activated successfully"
              : "Section deactivated successfully",
        };
      }
    );

    if (result.status !== 200) {
      return fail(
        res,
        result.status,
        result.message
      );
    }

    return res.json({
      success: true,
      message: result.message,
    });
  })
);

// ==========================================
// ADMIN: CREATE SUBJECT ASSESSMENT
// ==========================================

router.post(
  "/admin/assessments",
  adminOnly,
  handler(async (req, res) => {
    const collegeId = await getAdminCollege(req);

    if (!collegeId) {
      return fail(res, 403, "Admin college not assigned");
    }

    const {
      program_id,
      regulation_id,
      academic_session_id,
      semester_id,
      subject_id,
      exam_type_id,
      assessment_name,
      maximum_marks,
      minimum_pass_marks,
      weightage_percentage,
      examination_date,
    } = req.body;

    const ids = [
      program_id,
      regulation_id,
      academic_session_id,
      semester_id,
      subject_id,
      exam_type_id,
    ];

    if (!ids.every(validId)) {
      return fail(res, 400, "Invalid assessment information");
    }

    if (
      assessment_name !== null &&
      assessment_name !== undefined &&
      assessment_name !== "" &&
      !validText(assessment_name)
    ) {
      return fail(res, 400, "Invalid assessment name");
    }

    const max = Number(maximum_marks);

    if (!Number.isFinite(max) || max <= 0) {
      return fail(res, 400, "Maximum marks must be positive");
    }

    const pass =
      minimum_pass_marks === null ||
      minimum_pass_marks === undefined ||
      minimum_pass_marks === ""
        ? null
        : Number(minimum_pass_marks);

    if (
      pass !== null &&
      (!Number.isFinite(pass) || pass < 0 || pass > max)
    ) {
      return fail(res, 400, "Invalid minimum pass marks");
    }

    const weight =
      weightage_percentage === null ||
      weightage_percentage === undefined ||
      weightage_percentage === ""
        ? null
        : Number(weightage_percentage);

    if (
      weight !== null &&
      (!Number.isFinite(weight) || weight < 0 || weight > 100)
    ) {
      return fail(res, 400, "Invalid weightage");
    }

    const matches = await query(
      `SELECT
         sub.id,
         sub.subject_name,
         et.exam_name
       FROM subjects sub
       INNER JOIN semesters sem
         ON sem.id = sub.semester_id
       INNER JOIN degree_programs p
         ON p.id = sem.program_id
       INNER JOIN academic_regulations r
         ON r.id = :regulationId
       INNER JOIN academic_sessions sess
         ON sess.id = :sessionId
       INNER JOIN exam_types et
         ON et.id = :examTypeId
       INNER JOIN program_regulations pr
         ON pr.program_id = p.id
        AND pr.regulation_id = r.id
        AND pr.academic_session_id = sess.id
        AND pr.is_active = 1
       WHERE sub.id = :subjectId
         AND sem.id = :semesterId
         AND p.id = :programId
         AND p.college_id = :collegeId
         AND r.college_id = :collegeId
         AND sess.college_id = :collegeId
         AND et.college_id = :collegeId
         AND sub.is_active = 1
         AND sem.is_active = 1
         AND et.is_active = 1
       LIMIT 1`,
      {
        subjectId: subject_id,
        semesterId: semester_id,
        programId: program_id,
        regulationId: regulation_id,
        sessionId: academic_session_id,
        examTypeId: exam_type_id,
        collegeId,
      }
    );

    if (!matches.length) {
      return fail(
        res,
        400,
        "Invalid subject, semester, program, regulation, session or examination relationship"
      );
    }

    await execute(
      `INSERT INTO exam_assessments
       (
         college_id,
         program_id,
         regulation_id,
         academic_session_id,
         semester_id,
         subject_id,
         exam_type_id,
         assessment_name,
         maximum_marks,
         minimum_pass_marks,
         weightage_percentage,
         examination_date,
         created_by_id
       )
       VALUES
       (
         :collegeId,
         :programId,
         :regulationId,
         :sessionId,
         :semesterId,
         :subjectId,
         :examTypeId,
         :assessmentName,
         :maximumMarks,
         :minimumPassMarks,
         :weightage,
         :examinationDate,
         :createdBy
       )`,
      {
        collegeId,
        programId: program_id,
        regulationId: regulation_id,
        sessionId: academic_session_id,
        semesterId: semester_id,
        subjectId: subject_id,
        examTypeId: exam_type_id,
        assessmentName:
          assessment_name?.trim() ||
          `${matches[0].subject_name} - ${matches[0].exam_name}`,
        maximumMarks: max,
        minimumPassMarks: pass,
        weightage: weight,
        examinationDate: examination_date || null,
        createdBy: req.user.id,
      }
    );

    res.status(201).json({
      success: true,
      message: "Assessment created successfully",
    });
  })
);

// ==========================================
// ADMIN: LIST ASSESSMENTS
// ==========================================

router.get(
  "/admin/assessments",
  adminOnly,
  handler(async (req, res) => {
    const collegeId = await getAdminCollege(req);

    if (!collegeId) {
      return fail(res, 403, "Admin college not assigned");
    }

    const assessments = await query(
      `SELECT
         a.*,
         et.exam_name,
         et.exam_code,
         sub.subject_name,
         sub.subject_code,
         sem.semester_name,
         sem.year_number,
         sem.semester_number,
         p.program_name,
         r.regulation_name,
         sess.session_name
       FROM exam_assessments a
       INNER JOIN exam_types et
         ON et.id = a.exam_type_id
       INNER JOIN subjects sub
         ON sub.id = a.subject_id
       INNER JOIN semesters sem
         ON sem.id = a.semester_id
       INNER JOIN degree_programs p
         ON p.id = a.program_id
       INNER JOIN academic_regulations r
         ON r.id = a.regulation_id
       INNER JOIN academic_sessions sess
         ON sess.id = a.academic_session_id
       WHERE a.college_id = :collegeId
       ORDER BY a.created_at DESC, a.id DESC`,
      { collegeId }
    );

    res.json({
      success: true,
      data: assessments,
    });
  })
);

// ==========================================
// ADMIN: ENTER STUDENT MARKS
// ==========================================

router.put(
  "/admin/assessments/:id/marks/:studentId",
  adminOnly,
  handler(async (req, res) => {
    const collegeId = await getAdminCollege(req);

    if (!collegeId) {
      return fail(res, 403, "Admin college not assigned");
    }

    const { id, studentId } = req.params;
    const { marks_obtained, remarks } = req.body;

    if (!validId(id) || !validId(studentId)) {
      return fail(res, 400, "Invalid assessment or student ID");
    }

    const assessments = await query(
      `SELECT * FROM exam_assessments
       WHERE id = :id
         AND college_id = :collegeId
         AND is_active = 1
       LIMIT 1`,
      { id, collegeId }
    );

    const assessment = assessments[0];

    if (!assessment) {
      return fail(res, 404, "Assessment not found");
    }

    if (assessment.publication_status !== "DRAFT") {
      return fail(
        res,
        409,
        "Published assessment marks cannot be edited directly"
      );
    }

    if (
      marks_obtained !== null &&
      !validMarks(marks_obtained, assessment.maximum_marks)
    ) {
      return fail(res, 400, "Marks are outside the allowed range");
    }

    const students = await query(
      `SELECT s.id
       FROM students s
       INNER JOIN student_academic_history h
         ON h.student_id = s.id
       WHERE s.id = :studentId
         AND s.college_id = :collegeId
         AND s.program_id = :programId
         AND h.program_id = :programId
         AND h.regulation_id = :regulationId
         AND h.academic_session_id = :sessionId
         AND h.semester_id = :semesterId
         AND h.enrollment_status IN ('ENROLLED', 'COMPLETED')
       LIMIT 1`,
      {
        studentId,
        collegeId,
        programId: assessment.program_id,
        regulationId: assessment.regulation_id,
        sessionId: assessment.academic_session_id,
        semesterId: assessment.semester_id,
      }
    );

    if (!students.length) {
      return fail(
        res,
        400,
        "Student is not enrolled in this assessment's academic configuration"
      );
    }

    const marks =
      marks_obtained === null ? null : Number(marks_obtained);

    const resultStatus =
      marks === null
        ? "PENDING"
        : assessment.minimum_pass_marks === null
          ? "RECORDED"
          : marks >= Number(assessment.minimum_pass_marks)
            ? "PASS"
            : "FAIL";

    await execute(
      `INSERT INTO student_assessment_marks
       (
         student_id,
         assessment_id,
         marks_obtained,
         result_status,
         remarks,
         entered_by_id,
         updated_by_id
       )
       VALUES
       (
         :studentId,
         :assessmentId,
         :marks,
         :resultStatus,
         :remarks,
         :adminId,
         :adminId
       )
       ON DUPLICATE KEY UPDATE
         marks_obtained = VALUES(marks_obtained),
         result_status = VALUES(result_status),
         remarks = VALUES(remarks),
         updated_by_id = VALUES(updated_by_id)`,
      {
        studentId,
        assessmentId: id,
        marks,
        resultStatus,
        remarks: remarks || null,
        adminId: req.user.id,
      }
    );

    res.json({
      success: true,
      message: "Student marks saved successfully",
    });
  })
);

// ==========================================
// ADMIN: SAFE RESULT PUBLICATION
// INDIVIDUAL + MULTIPLE SUBJECTS
// ==========================================

async function publishAssessmentBatch(collegeId, assessmentIds) {
  return db.transaction(async (transaction) => {
    const ids = [...new Set(assessmentIds.map(Number))]
      .sort((a, b) => a - b);

    const assessments = await query(
      `SELECT
         a.*,
         sub.subject_name
       FROM exam_assessments a
       INNER JOIN subjects sub
         ON sub.id = a.subject_id
       WHERE a.id IN (:ids)
         AND a.college_id = :collegeId
         AND a.is_active = 1
       ORDER BY a.id
       FOR UPDATE`,
      { ids, collegeId },
      transaction
    );

    const reject = (message) => {
      const error = new Error(message);
      error.publicationValidation = true;
      throw error;
    };

    if (assessments.length !== ids.length) {
      reject("One or more assessments were not found.");
    }

    const first = assessments[0];

    const scopeFields = [
      "program_id",
      "regulation_id",
      "academic_session_id",
      "semester_id",
      "exam_type_id",
    ];

    // Prevent mixing different examinations or semesters.

    for (const assessment of assessments) {
      const sameScope = scopeFields.every(
        (field) =>
          Number(assessment[field]) === Number(first[field])
      );

      if (!sameScope) {
        reject(
          "All selected assessments must belong to the same academic configuration."
        );
      }

      if (assessment.publication_status !== "DRAFT") {
        reject(
          `${assessment.subject_name} is not in draft status.`
        );
      }

      const [counts] = await query(
        `SELECT
           COUNT(DISTINCT s.id) AS total_students,

           COUNT(DISTINCT CASE
             WHEN sam.id IS NOT NULL
               AND (
                 (
                   sam.marks_obtained IS NOT NULL
                   AND sam.marks_obtained >= 0
                   AND sam.marks_obtained <= :maximumMarks
                   AND sam.result_status IN (
                     'PASS', 'FAIL', 'RECORDED'
                   )
                 )
                 OR (
                   sam.marks_obtained IS NULL
                   AND sam.result_status = 'ABSENT'
                 )
               )
             THEN s.id
           END) AS completed_students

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
           AND sah.enrollment_status = 'ENROLLED'`,
        {
          collegeId,
          assessmentId: assessment.id,
          programId: assessment.program_id,
          regulationId: assessment.regulation_id,
          sessionId: assessment.academic_session_id,
          semesterId: assessment.semester_id,
          maximumMarks: assessment.maximum_marks,
        },
        transaction
      );

      const total = Number(counts?.total_students || 0);
      const completed = Number(
        counts?.completed_students || 0
      );

      if (total === 0) {
        reject(
          `${assessment.subject_name}: No eligible students found.`
        );
      }

      if (completed !== total) {
        reject(
          `${assessment.subject_name}: ${
            total - completed
          } student mark(s) are pending or invalid.`
        );
      }
    }

    // All selected assessments passed validation.

    await execute(
      `UPDATE exam_assessments
       SET publication_status = 'PUBLISHED',
           published_at = NOW(),
           updated_at = NOW()
       WHERE id IN (:ids)
         AND college_id = :collegeId
         AND publication_status = 'DRAFT'
         AND is_active = 1`,
      { ids, collegeId },
      transaction
    );

    return {
      total_published: ids.length,
      assessment_ids: ids,
    };
  });
}

// ==========================================
// ADMIN: BULK PUBLISH ASSESSMENTS
// ==========================================

router.patch(
  "/admin/assessments/bulk/publish",
  adminOnly,
  handler(async (req, res) => {
    const collegeId = await getAdminCollege(req);

    if (!collegeId) {
      return fail(res, 403, "Admin college not assigned");
    }

    const { assessment_ids } = req.body || {};

    if (
      !Array.isArray(assessment_ids) ||
      assessment_ids.length === 0 ||
      assessment_ids.length > 200 ||
      !assessment_ids.every(validId)
    ) {
      return fail(
        res,
        400,
        "Select between 1 and 200 valid assessments."
      );
    }

    try {
      const data = await publishAssessmentBatch(
        collegeId,
        assessment_ids
      );

      return res.json({
        success: true,
        message:
          `${data.total_published} assessment(s) published successfully.`,
        data,
      });
    } catch (error) {
      if (error.publicationValidation) {
        return fail(res, 409, error.message);
      }

      throw error;
    }
  })
);

// ==========================================
// ADMIN: INDIVIDUAL PUBLISH ASSESSMENT
// ==========================================

router.patch(
  "/admin/assessments/:id/publish",
  adminOnly,
  handler(async (req, res) => {
    const collegeId = await getAdminCollege(req);

    if (!collegeId) {
      return fail(res, 403, "Admin college not assigned");
    }

    const { id } = req.params;

    if (!validId(id)) {
      return fail(res, 400, "Invalid assessment ID");
    }

    try {
      const data = await publishAssessmentBatch(
        collegeId,
        [Number(id)]
      );

      return res.json({
        success: true,
        message: "Assessment published successfully.",
        data,
      });
    } catch (error) {
      if (error.publicationValidation) {
        return fail(res, 409, error.message);
      }

      throw error;
    }
  })
);

// ==========================================
// STUDENT: COMPLETE PROFILE
// ==========================================

router.get(
  "/student/profile",
  studentOnly,
  handler(async (req, res) => {
    const student = await getStudent(req);

    if (!student) {
      return fail(res, 404, "Student profile not found");
    }

    const rows = await query(
      `SELECT
         s.id,
         s.first_name,
         s.last_name,
         u.name,
         u.email,
         u.profile_image,
         s.registration_number,
         s.roll_number,
         s.phone,
         s.date_of_birth,
         s.gender,
         s.father_name,
         s.mother_name,
         s.guardian_phone,
         s.emergency_contact,
         s.address,
         s.admission_date,
         s.current_year,
         s.current_semester,
         s.status,
         s.college_id,
         s.department_id,
         s.program_id,
         s.academic_session_id,
         s.section_id,
         s.regulation_id,
         d.name AS department_name,
         p.program_name,
         p.program_code,
         p.duration_years,
         p.total_semesters,
         sess.session_name,
         sec.section_name,
         reg.regulation_code,
         reg.regulation_name
       FROM students s
       INNER JOIN users u ON u.id = s.user_id
       LEFT JOIN departments d
         ON d.id = s.department_id
       LEFT JOIN degree_programs p
         ON p.id = s.program_id
       LEFT JOIN academic_sessions sess
         ON sess.id = s.academic_session_id
       LEFT JOIN student_sections sec
         ON sec.id = s.section_id
       LEFT JOIN academic_regulations reg
         ON reg.id = s.regulation_id
       WHERE s.id = :studentId
       LIMIT 1`,
      { studentId: student.id }
    );

    res.json({
      success: true,
      data: rows[0],
    });
  })
);

// ==========================================
// STUDENT: AVAILABLE ACADEMIC HISTORY
// ==========================================

router.get(
  "/student/semesters",
  studentOnly,
  handler(async (req, res) => {
    const student = await getStudent(req);

    if (!student) {
      return fail(res, 404, "Student profile not found");
    }

    const semesters = await query(
      `SELECT
         h.id,
         h.academic_session_id,
         h.regulation_id,
         h.semester_id,
         h.enrollment_status,
         h.promotion_status,
         sem.year_number,
         sem.semester_number,
         sem.semester_name,
         sess.session_name,
         reg.regulation_name,
         sec.section_name
       FROM student_academic_history h
       INNER JOIN semesters sem
         ON sem.id = h.semester_id
       INNER JOIN academic_sessions sess
         ON sess.id = h.academic_session_id
       LEFT JOIN academic_regulations reg
         ON reg.id = h.regulation_id
       LEFT JOIN student_sections sec
         ON sec.id = h.section_id
       WHERE h.student_id = :studentId
       ORDER BY sess.start_date, sem.semester_number`,
      { studentId: student.id }
    );

    res.json({
      success: true,
      data: semesters,
    });
  })
);

// ==========================================
// STUDENT: PUBLISHED ASSESSMENT MARKS
// ==========================================

router.get(
  "/student/results",
  studentOnly,
  handler(async (req, res) => {
    const student = await getStudent(req);

    if (!student) {
      return fail(res, 404, "Student profile not found");
    }

    const { semester_id, academic_session_id } = req.query;

    if (
      (semester_id !== undefined && !validId(semester_id)) ||
      (academic_session_id !== undefined &&
        !validId(academic_session_id))
    ) {
      return fail(res, 400, "Invalid semester or session ID");
    }

    const results = await query(
      `SELECT
         a.id AS assessment_id,
         a.assessment_name,
         a.examination_date,
         a.maximum_marks,
         a.minimum_pass_marks,
         a.weightage_percentage,
         a.published_at,
         et.exam_name,
         et.exam_code,
         et.display_order,
         sub.id AS subject_id,
         sub.subject_code,
         sub.subject_name,
         sem.id AS semester_id,
         sem.year_number,
         sem.semester_number,
         sem.semester_name,
         sess.id AS academic_session_id,
         sess.session_name,
         reg.regulation_name,
         m.marks_obtained,
         m.result_status,
         m.remarks
       FROM student_assessment_marks m
       INNER JOIN exam_assessments a
         ON a.id = m.assessment_id
       INNER JOIN exam_types et
         ON et.id = a.exam_type_id
       INNER JOIN subjects sub
         ON sub.id = a.subject_id
       INNER JOIN semesters sem
         ON sem.id = a.semester_id
       INNER JOIN academic_sessions sess
         ON sess.id = a.academic_session_id
       INNER JOIN academic_regulations reg
         ON reg.id = a.regulation_id
       INNER JOIN student_academic_history h
         ON h.student_id = m.student_id
        AND h.program_id = a.program_id
        AND h.regulation_id = a.regulation_id
        AND h.academic_session_id = a.academic_session_id
        AND h.semester_id = a.semester_id
       WHERE m.student_id = :studentId
         AND a.college_id = :collegeId
         AND a.publication_status = 'PUBLISHED'
         AND a.is_active = 1
         AND (
           :semesterId IS NULL
           OR a.semester_id = :semesterId
         )
         AND (
           :sessionId IS NULL
           OR a.academic_session_id = :sessionId
         )
       ORDER BY
         sess.start_date,
         sem.semester_number,
         sub.subject_name,
         et.display_order,
         a.id`,
      {
        studentId: student.id,
        collegeId: student.college_id,
        semesterId: semester_id || null,
        sessionId: academic_session_id || null,
      }
    );

    res.json({
      success: true,
      data: results,
    });
  })
);



/* ==========================================
   ADMIN: LIST STUDENT ACADEMIC ENROLLMENTS
   GET /api/academics/admin/enrollments
========================================== */

router.get(
  "/admin/enrollments",
  adminOnly,
  handler(async (req, res) => {
    const collegeId = await getAdminCollege(req);

    if (!collegeId) {
      return fail(
        res,
        403,
        "Active admin college account required"
      );
    }

    const students = await query(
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
         sem.semester_name

       FROM students s

       LEFT JOIN student_academic_history h
         ON h.id = (
           SELECT h2.id
           FROM student_academic_history h2
           WHERE h2.student_id = s.id
           ORDER BY
             CASE
               WHEN h2.enrollment_status = 'ENROLLED'
               THEN 0
               ELSE 1
             END,
             h2.enrolled_at DESC,
             h2.id DESC
           LIMIT 1
         )

       LEFT JOIN degree_programs p
         ON p.id = COALESCE(h.program_id, s.program_id)
        AND p.college_id = s.college_id

       LEFT JOIN academic_sessions sess
         ON sess.id = COALESCE(
           h.academic_session_id,
           s.academic_session_id
         )
        AND sess.college_id = s.college_id

       LEFT JOIN academic_regulations reg
         ON reg.id = COALESCE(
           h.regulation_id,
           s.regulation_id
         )
        AND reg.college_id = s.college_id

       LEFT JOIN semesters sem
         ON sem.id = h.semester_id

       LEFT JOIN student_sections sec
         ON sec.id = COALESCE(h.section_id, s.section_id)
        AND sec.college_id = s.college_id

       WHERE s.college_id = :collegeId
         AND s.is_active = 1
         AND s.status = 'ACTIVE'

       ORDER BY s.id DESC`,
      { collegeId }
    );

    return res.json({
      success: true,
      data: students,
    });
  })
);

// ==========================================
// ADMIN: CREATE BULK SUBJECT ASSESSMENTS
// ==========================================

router.post(
  "/admin/assessments/bulk",
  adminOnly,
  handler(async (req, res) => {
    const collegeId = await getAdminCollege(req);

    if (!collegeId) {
      return fail(res, 403, "Admin college not assigned");
    }

    const {
      program_id,
      regulation_id,
      academic_session_id,
      semester_id,
      exam_type_id,
      assessments,
    } = req.body;

    // Validate academic configuration

    const ids = [
      program_id,
      regulation_id,
      academic_session_id,
      semester_id,
      exam_type_id,
    ];

    if (!ids.every(validId)) {
      return fail(
        res,
        400,
        "Complete academic configuration is required"
      );
    }

    if (
      !Array.isArray(assessments) ||
      assessments.length === 0 ||
      assessments.length > 200
    ) {
      return fail(
        res,
        400,
        "Select between 1 and 200 subjects or labs"
      );
    }

    const configuration = {
      collegeId: Number(collegeId),
      programId: Number(program_id),
      regulationId: Number(regulation_id),
      sessionId: Number(academic_session_id),
      semesterId: Number(semester_id),
      examTypeId: Number(exam_type_id),
    };

    // Validate every selected assessment

    const selectedSubjects = new Set();
    const normalized = [];

    for (const item of assessments) {
      if (!item || !validId(item.subject_id)) {
        return fail(res, 400, "Invalid subject ID");
      }

      const subjectId = Number(item.subject_id);

      if (selectedSubjects.has(subjectId)) {
        return fail(
          res,
          400,
          `Duplicate subject selected: ${subjectId}`
        );
      }

      selectedSubjects.add(subjectId);

      const maximum = Number(item.maximum_marks);
      const minimum = Number(item.minimum_pass_marks);

      if (
        item.maximum_marks === null ||
        item.maximum_marks === "" ||
        !Number.isFinite(maximum) ||
        maximum <= 0 ||
        maximum > 999999.99
      ) {
        return fail(
          res,
          400,
          `Invalid maximum marks for subject ${subjectId}`
        );
      }

      if (
        item.minimum_pass_marks === null ||
        item.minimum_pass_marks === undefined ||
        item.minimum_pass_marks === "" ||
        !Number.isFinite(minimum) ||
        minimum < 0 ||
        minimum > maximum
      ) {
        return fail(
          res,
          400,
          `Invalid passing marks for subject ${subjectId}`
        );
      }

      const weightage =
        item.weightage_percentage === null ||
        item.weightage_percentage === undefined ||
        item.weightage_percentage === ""
          ? null
          : Number(item.weightage_percentage);

      if (
        weightage !== null &&
        (
          !Number.isFinite(weightage) ||
          weightage < 0 ||
          weightage > 100
        )
      ) {
        return fail(
          res,
          400,
          `Invalid weightage for subject ${subjectId}`
        );
      }

      const assessmentName =
        item.assessment_name === null ||
        item.assessment_name === undefined ||
        item.assessment_name === ""
          ? null
          : item.assessment_name;

      if (
        assessmentName !== null &&
        !validText(assessmentName, 150)
      ) {
        return fail(
          res,
          400,
          `Invalid assessment name for subject ${subjectId}`
        );
      }

      const examinationDate = item.examination_date || null;

      if (examinationDate !== null) {
        const parsedDate = new Date(examinationDate);

        if (
          typeof examinationDate !== "string" ||
          !/^\d{4}-\d{2}-\d{2}$/.test(examinationDate) ||
          !Number.isFinite(parsedDate.getTime()) ||
          parsedDate.toISOString().slice(0, 10) !== examinationDate
        ) {
          return fail(
            res,
            400,
            `Invalid examination date for subject ${subjectId}`
          );
        }
      }

      normalized.push({
        subjectId,
        maximum,
        minimum,
        weightage,
        assessmentName,
        examinationDate,
      });
    }

    // Validate program, regulation, session,
    // semester and examination relationship

    const academicMatches = await query(
      `SELECT
         p.id AS program_id,
         p.program_name,
         sem.id AS semester_id,
         sem.semester_name,
         et.id AS exam_type_id,
         et.exam_name

       FROM degree_programs p

       INNER JOIN semesters sem
         ON sem.program_id = p.id
        AND sem.id = :semesterId

       INNER JOIN academic_regulations r
         ON r.id = :regulationId
        AND r.college_id = p.college_id

       INNER JOIN academic_sessions sess
         ON sess.id = :sessionId
        AND sess.college_id = p.college_id

       INNER JOIN exam_types et
         ON et.id = :examTypeId
        AND et.college_id = p.college_id

       INNER JOIN program_regulations pr
         ON pr.program_id = p.id
        AND pr.regulation_id = r.id
        AND pr.academic_session_id = sess.id
        AND pr.is_active = 1

       WHERE p.id = :programId
         AND p.college_id = :collegeId
         AND p.is_active = 1
         AND sem.is_active = 1
         AND r.is_active = 1
         AND sess.is_active = 1
         AND et.is_active = 1

       LIMIT 1`,
      configuration
    );

    if (!academicMatches.length) {
      return fail(
        res,
        400,
        "Invalid academic configuration. Check program regulation mapping."
      );
    }

    const academic = academicMatches[0];

    // Validate selected subjects

    const subjectIds = normalized.map(
      (item) => item.subjectId
    );

    const subjects = await query(
      `SELECT
         sub.id,
         sub.subject_name,
         sub.subject_code,
         sub.subject_type

       FROM subjects sub

       INNER JOIN semesters sem
         ON sem.id = sub.semester_id

       INNER JOIN degree_programs p
         ON p.id = sem.program_id

       WHERE sub.id IN (:subjectIds)
         AND sub.semester_id = :semesterId
         AND sem.program_id = :programId
         AND p.college_id = :collegeId
         AND sub.is_active = 1`,
      {
        ...configuration,
        subjectIds,
      }
    );

    if (subjects.length !== subjectIds.length) {
      return fail(
        res,
        400,
        "One or more subjects do not belong to the selected semester"
      );
    }

    const subjectMap = new Map(
      subjects.map((subject) => [
        Number(subject.id),
        subject,
      ])
    );

    // Prepare assessment names

    for (const item of normalized) {
      const subject = subjectMap.get(item.subjectId);

      item.finalName =
        item.assessmentName?.trim() ||
        `${subject.subject_name} - ${academic.exam_name}`;

      if (!validText(item.finalName, 150)) {
        return fail(
          res,
          400,
          `Assessment name is too long for ${subject.subject_name}`
        );
      }
    }

    // Save the entire batch using a transaction

    const created = [];
    const skipped = [];

    try {
      await db.transaction(async (transaction) => {
        for (const item of normalized) {
          const subject = subjectMap.get(item.subjectId);

          // Check whether assessment already exists

          const existing = await query(
            `SELECT
               id,
               assessment_name,
               publication_status

             FROM exam_assessments

             WHERE college_id = :collegeId
               AND program_id = :programId
               AND regulation_id = :regulationId
               AND academic_session_id = :sessionId
               AND semester_id = :semesterId
               AND subject_id = :subjectId
               AND exam_type_id = :examTypeId

             LIMIT 1`,
            {
              ...configuration,
              subjectId: item.subjectId,
            },
            transaction
          );

          // Preserve existing draft and published assessments

          if (existing.length) {
            skipped.push({
              assessment_id: existing[0].id,
              subject_id: item.subjectId,
              subject_name: subject.subject_name,
              subject_code: subject.subject_code,
              publication_status:
                existing[0].publication_status,
              reason: "Assessment already configured",
            });

            continue;
          }

          // Create new assessment

          await execute(
            `INSERT INTO exam_assessments
             (
               college_id,
               program_id,
               regulation_id,
               academic_session_id,
               semester_id,
               subject_id,
               exam_type_id,
               assessment_name,
               maximum_marks,
               minimum_pass_marks,
               weightage_percentage,
               examination_date,
               publication_status,
               is_active,
               created_by_id
             )
             VALUES
             (
               :collegeId,
               :programId,
               :regulationId,
               :sessionId,
               :semesterId,
               :subjectId,
               :examTypeId,
               :assessmentName,
               :maximumMarks,
               :minimumPassMarks,
               :weightage,
               :examinationDate,
               'DRAFT',
               1,
               :createdBy
             )`,
            {
              ...configuration,
              subjectId: item.subjectId,
              assessmentName: item.finalName,
              maximumMarks: item.maximum,
              minimumPassMarks: item.minimum,
              weightage: item.weightage,
              examinationDate: item.examinationDate,
              createdBy: req.user.id,
            },
            transaction
          );

          created.push({
            subject_id: item.subjectId,
            subject_name: subject.subject_name,
            subject_code: subject.subject_code,
            subject_type: subject.subject_type,
            assessment_name: item.finalName,
            maximum_marks: item.maximum,
            minimum_pass_marks: item.minimum,
            publication_status: "DRAFT",
          });
        }
      });

      return res.status(created.length ? 201 : 200).json({
        success: true,

        message:
          `${created.length} assessment(s) created. ` +
          `${skipped.length} existing assessment(s) skipped.`,

        data: {
          total_selected: normalized.length,
          total_created: created.length,
          total_skipped: skipped.length,
          created,
          skipped,
        },
      });
    } catch (error) {
      if (
        error.name === "SequelizeUniqueConstraintError" ||
        error.original?.code === "ER_DUP_ENTRY"
      ) {
        return fail(
          res,
          409,
          "An assessment was configured concurrently. Refresh and try again."
        );
      }

      throw error;
    }
  })
);


// ==========================================
// ADMIN: ASSIGN REGULATION TO PROGRAM
// ==========================================

router.post(
  "/admin/program-regulations",
  adminOnly,
  handler(async (req, res) => {
    const collegeId = await getAdminCollege(req);

    if (!collegeId) {
      return fail(res, 403, "Admin college not assigned");
    }

    const {
      program_id,
      regulation_id,
      academic_session_id,
    } = req.body;

    if (
      ![
        program_id,
        regulation_id,
        academic_session_id,
      ].every(validId)
    ) {
      return fail(
        res,
        400,
        "Program, regulation and academic session are required"
      );
    }

    const params = {
      collegeId,
      programId: program_id,
      regulationId: regulation_id,
      sessionId: academic_session_id,
    };

    // Validate active program, regulation and session
    // All records must belong to the admin's college.

    const matches = await query(
      `SELECT
         p.id AS program_id,
         r.id AS regulation_id,
         s.id AS academic_session_id
       FROM degree_programs p
       INNER JOIN academic_regulations r
         ON r.id = :regulationId
        AND r.college_id = p.college_id
       INNER JOIN academic_sessions s
         ON s.id = :sessionId
        AND s.college_id = p.college_id
       WHERE p.id = :programId
         AND p.college_id = :collegeId
         AND p.is_active = 1
         AND r.is_active = 1
         AND s.is_active = 1
       LIMIT 1`,
      params
    );

    if (!matches.length) {
      return fail(
        res,
        400,
        "Invalid or inactive program, regulation or session"
      );
    }

    // Check whether mapping already exists.

    const existing = await query(
      `SELECT id, is_active
       FROM program_regulations
       WHERE program_id = :programId
         AND regulation_id = :regulationId
         AND academic_session_id = :sessionId
       LIMIT 1`,
      params
    );

    if (existing.length) {
      if (Number(existing[0].is_active) === 1) {
        return res.json({
          success: true,
          message: "Regulation is already assigned to this program",
        });
      }

      await execute(
        `UPDATE program_regulations
         SET is_active = 1,
             updated_at = NOW()
         WHERE id = :id`,
        { id: existing[0].id }
      );

      return res.json({
        success: true,
        message: "Regulation mapping activated successfully",
      });
    }

    // Create new mapping.

    try {
      await execute(
        `INSERT INTO program_regulations
         (
           program_id,
           regulation_id,
           academic_session_id,
           is_active
         )
         VALUES
         (
           :programId,
           :regulationId,
           :sessionId,
           1
         )`,
        params
      );
    } catch (err) {
      if (
        err.name === "SequelizeUniqueConstraintError" ||
        err.original?.code === "ER_DUP_ENTRY"
      ) {
        return fail(
          res,
          409,
          "Mapping already exists. Please refresh."
        );
      }

      throw err;
    }

    return res.status(201).json({
      success: true,
      message: "Regulation assigned successfully",
    });
  })
);

module.exports = router;