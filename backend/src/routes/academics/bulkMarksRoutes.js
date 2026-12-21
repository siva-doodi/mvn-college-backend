
const express = require("express");
const { QueryTypes } = require("sequelize");
const { verifyToken, allowRoles } = require("../../middleware/authMiddleware");
const { Student } = require("../../models/students");
const XLSX = require("xlsx");
const multer = require("multer");
const router = express.Router();
const db = Student.sequelize;

router.use(verifyToken, allowRoles("admin"));

const validId = (value) =>
  Number.isSafeInteger(Number(value)) && Number(value) > 0;

const query = (sql, replacements, transaction) =>
  db.query(sql, {
    replacements,
    type: QueryTypes.SELECT,
    ...(transaction ? { transaction } : {}),
  });

function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;

  text = text.replace(/^\uFEFF/, "");

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      if (field.length) {
        throw new Error("Invalid CSV quotation");
      }
      quoted = true;
    } else if (ch === ",") {
      row.push(field.trim());
      field = "";
    } else if (ch === "\n") {
      row.push(field.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      field = "";
    } else if (ch !== "\r") {
      field += ch;
    }
  }

  if (quoted) throw new Error("Unclosed CSV quotation");

  row.push(field.trim());
  if (row.some(Boolean)) rows.push(row);

  return rows;
}

async function adminCollege(req, transaction) {
  const rows = await query(
    `SELECT college_id FROM users
     WHERE id = :id AND role = 'admin'
       AND status = 'active' AND is_active = 1
     LIMIT 1`,
    { id: req.user.id },
    transaction
  );

  return rows[0]?.college_id;
}

async function getAssessment(id, collegeId, transaction, lock = false) {
  const rows = await query(
    `SELECT ea.*
     FROM exam_assessments ea
     INNER JOIN degree_programs p
       ON p.id = ea.program_id
       AND p.college_id = :collegeId
     INNER JOIN semesters sem
       ON sem.id = ea.semester_id
       AND sem.program_id = p.id
     INNER JOIN subjects sub
       ON sub.id = ea.subject_id
       AND sub.semester_id = sem.id
     INNER JOIN exam_types et
       ON et.id = ea.exam_type_id
       AND et.college_id = :collegeId
     INNER JOIN academic_regulations r
       ON r.id = ea.regulation_id
       AND r.college_id = :collegeId
     INNER JOIN academic_sessions sess
       ON sess.id = ea.academic_session_id
       AND sess.college_id = :collegeId
     WHERE ea.id = :id
       AND ea.college_id = :collegeId
       AND ea.is_active = 1
     LIMIT 1
     ${lock ? "FOR UPDATE" : ""}`,
    { id, collegeId },
    transaction
  );

  return rows[0];
}

async function eligibleStudents(assessment, collegeId, transaction) {
  return query(
    `SELECT DISTINCT
       s.id AS student_id,
       s.registration_number,
       s.roll_number,
       s.first_name,
       s.last_name
     FROM student_academic_history h
     INNER JOIN students s
       ON s.id = h.student_id
       AND s.college_id = :collegeId
       AND s.program_id = h.program_id
       AND s.is_active = 1
       AND s.status = 'ACTIVE'
     WHERE h.program_id = :programId
       AND h.regulation_id = :regulationId
       AND h.academic_session_id = :sessionId
       AND h.semester_id = :semesterId
       AND h.enrollment_status = 'ENROLLED'
     ORDER BY s.roll_number, s.id`,
    {
      collegeId,
      programId: assessment.program_id,
      regulationId: assessment.regulation_id,
      sessionId: assessment.academic_session_id,
      semesterId: assessment.semester_id,
    },
    transaction
  );
}

function validateCSV(text, students, assessment) {
  const rows = parseCSV(text);

  if (!rows.length) {
    throw new Error("CSV file is empty");
  }

  const expected = [
    "registration_number",
    "marks_obtained",
    "remarks",
  ];

  const headers = rows[0].map((v) => v.toLowerCase());

  if (
    headers.length !== expected.length ||
    headers.some((v, i) => v !== expected[i])
  ) {
    throw new Error(
      "CSV headers must be: registration_number,marks_obtained,remarks"
    );
  }

  const byRegistration = new Map(
    students.map((s) => [
      String(s.registration_number).trim(),
      s,
    ])
  );

  const seen = new Set();
  const errors = [];
  const valid = [];

  const maximum = Number(assessment.maximum_marks);
  const minimum = Number(assessment.minimum_pass_marks);

  if (
    !Number.isFinite(maximum) ||
    maximum <= 0 ||
    !Number.isFinite(minimum) ||
    minimum < 0 ||
    minimum > maximum
  ) {
    throw new Error("Assessment marks configuration is invalid");
  }

  rows.slice(1).forEach((row, index) => {
    const line = index + 2;

    if (row.length !== 3) {
      errors.push(`Row ${line}: Expected exactly 3 columns`);
      return;
    }

    const registration = row[0].trim();
    const rawMarks = row[1].trim();
    const remarks = row[2].trim();

    if (!registration) {
      errors.push(`Row ${line}: Registration number missing`);
      return;
    }

    if (seen.has(registration)) {
      errors.push(`Row ${line}: Duplicate ${registration}`);
      return;
    }

    seen.add(registration);

    const student = byRegistration.get(registration);

    if (!student) {
      errors.push(
        `Row ${line}: ${registration} is not eligible for this assessment`
      );
      return;
    }

    if (
      rawMarks === "" ||
      !/^(?:\d+)(?:\.\d{1,2})?$/.test(rawMarks)
    ) {
      errors.push(
        `Row ${line}: Marks must be a non-negative number with at most 2 decimals`
      );
      return;
    }

    const marks = Number(rawMarks);

    if (!Number.isFinite(marks) || marks > maximum) {
      errors.push(
        `Row ${line}: Marks must be between 0 and ${maximum}`
      );
      return;
    }

    if (remarks.length > 255) {
      errors.push(`Row ${line}: Remarks exceed 255 characters`);
      return;
    }

    valid.push({
      student_id: student.student_id,
      registration_number: registration,
      student_name:
        `${student.first_name} ${student.last_name}`.trim(),
      marks_obtained: marks,
      result_status: marks >= minimum ? "PASS" : "FAIL",
      remarks,
    });
  });

  if (!valid.length) {
    errors.push("No valid marks found");
  }

  return { valid, errors };
}

// Download CSV template
router.get("/:id/template", async (req, res, next) => {

  // Allow the dedicated Excel template route to handle this request.
  if (req.params.id === "excel") {
    return next("route");
  }
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid assessment ID",
      });
    }

    const collegeId = await adminCollege(req);

    if (!collegeId) {
      return res.status(403).json({
        success: false,
        message: "Admin access denied",
      });
    }

    const assessment = await getAssessment(
      Number(req.params.id),
      collegeId
    );

    if (!assessment) {
      return res.status(404).json({
        success: false,
        message: "Assessment not found",
      });
    }

    if (assessment.publication_status !== "DRAFT") {
      return res.status(409).json({
        success: false,
        message: "Only draft assessments can be uploaded",
      });
    }

    const students = await eligibleStudents(
      assessment,
      collegeId
    );

    const escapeCSV = (value) => {
      const str = String(value ?? "");
      return `"${str.replace(/"/g, '""')}"`;
    };

    const lines = [
      "registration_number,marks_obtained,remarks",
      ...students.map((s) =>
        [s.registration_number, "", ""]
          .map(escapeCSV)
          .join(",")
      ),
    ];

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="assessment-${assessment.id}-marks.csv"`
    );

    return res.send("\uFEFF" + lines.join("\r\n"));
  } catch (error) {
    next(error);
  }
});

// Shared validation for preview and save
async function processUpload(req, res, save) {
  let transaction;

  try {
    const id = Number(req.params.id);

    if (!validId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid assessment ID",
      });
    }

    if (typeof req.body !== "string") {
      return res.status(400).json({
        success: false,
        message: "CSV text required",
      });
    }

    if (save) {
      transaction = await db.transaction();
    }

    const collegeId = await adminCollege(req, transaction);

    if (!collegeId) {
      if (transaction) await transaction.rollback();

      return res.status(403).json({
        success: false,
        message: "Admin access denied",
      });
    }

    const assessment = await getAssessment(
      id,
      collegeId,
      transaction,
      save
    );

    if (!assessment) {
      if (transaction) await transaction.rollback();

      return res.status(404).json({
        success: false,
        message: "Assessment not found",
      });
    }

    if (assessment.publication_status !== "DRAFT") {
      if (transaction) await transaction.rollback();

      return res.status(409).json({
        success: false,
        message: "Published assessments cannot be modified",
      });
    }

    const students = await eligibleStudents(
      assessment,
      collegeId,
      transaction
    );

    const { valid, errors } = validateCSV(
      req.body,
      students,
      assessment
    );

    if (errors.length) {
      if (transaction) await transaction.rollback();

      return res.status(422).json({
        success: false,
        message: "CSV validation failed. No marks were saved.",
        data: { rows: valid, errors },
      });
    }

    if (!save) {
      return res.json({
        success: true,
        data: {
          rows: valid,
          total: valid.length,
          eligible_students: students.length,
        },
      });
    }

    for (const row of valid) {
      await db.query(
        `INSERT INTO student_assessment_marks
         (
           student_id,
           assessment_id,
           marks_obtained,
           result_status,
           remarks,
           entered_by_id,
           updated_by_id,
           created_at,
           updated_at
         )
         VALUES
         (
           :studentId,
           :assessmentId,
           :marks,
           :status,
           :remarks,
           :adminId,
           :adminId,
           NOW(),
           NOW()
         )
         ON DUPLICATE KEY UPDATE
           marks_obtained = VALUES(marks_obtained),
           result_status = VALUES(result_status),
           remarks = VALUES(remarks),
           updated_by_id = VALUES(updated_by_id),
           updated_at = NOW()`,
        {
          replacements: {
            studentId: row.student_id,
            assessmentId: id,
            marks: row.marks_obtained,
            status: row.result_status,
            remarks: row.remarks || null,
            adminId: req.user.id,
          },
          transaction,
        }
      );
    }

    await transaction.commit();
    transaction = null;

    return res.json({
      success: true,
      message: `${valid.length} student marks saved successfully`,
      data: { saved: valid.length },
    });
  } catch (error) {
    if (transaction && !transaction.finished) {
      await transaction.rollback();
    }

    if (
      error.message === "Invalid CSV quotation" ||
      error.message === "Unclosed CSV quotation" ||
      error.message.startsWith("CSV headers") ||
      error.message === "CSV file is empty" ||
      error.message === "Assessment marks configuration is invalid"
    ) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    throw error;
  }
}

const csvBody = express.text({
  type: "text/csv",
  limit: "2mb",
});

router.post(
  "/:id/preview",

  // Skip the CSV route for Excel preview requests.
  (req, res, next) => {
    if (req.params.id === "excel") {
      return next("route");
    }

    next();
  },

  csvBody,

  (req, res, next) => {
    processUpload(req, res, false).catch(next);
  }
);

router.post(
  "/:id/import",

  // Skip the CSV route for Excel import requests.
  (req, res, next) => {
    if (req.params.id === "excel") {
      return next("route");
    }

    next();
  },

  csvBody,

  (req, res, next) => {
    processUpload(req, res, true).catch(next);
  }
);

// ======================================================
// YEAR-WISE BULK MARKS - MASTER DATA
// ======================================================

router.get("/excel/master-data", async (req, res, next) => {
  try {
    const collegeId = await adminCollege(req);

    if (!collegeId) {
      return res.status(403).json({
        success: false,
        message: "Admin access denied",
      });
    }

    const replacements = { collegeId };

    const [
      programs,
      sessions,
      regulations,
      programRegulations,
      semesters,
      subjects,
      subjectTypes,
      examTypes,
      assessments,
      enrollments,
    ] = await Promise.all([
      query(
        `SELECT id, program_name, program_code,
                duration_years, semesters_per_year,
                total_semesters
         FROM degree_programs
         WHERE college_id = :collegeId
           AND is_active = 1
         ORDER BY program_name`,
        replacements
      ),

      query(
        `SELECT id, session_name, is_current
         FROM academic_sessions
         WHERE college_id = :collegeId
           AND is_active = 1
         ORDER BY start_date DESC`,
        replacements
      ),

      query(
        `SELECT id, regulation_code, regulation_name
         FROM academic_regulations
         WHERE college_id = :collegeId
           AND is_active = 1
         ORDER BY regulation_name`,
        replacements
      ),

      query(
        `SELECT pr.id,
                 pr.program_id,
                pr.regulation_id,
                pr.academic_session_id
         FROM program_regulations pr
         INNER JOIN degree_programs p
           ON p.id = pr.program_id
         INNER JOIN academic_regulations r
           ON r.id = pr.regulation_id
         INNER JOIN academic_sessions acs
           ON acs.id = pr.academic_session_id
         WHERE p.college_id = :collegeId
           AND r.college_id = :collegeId
           AND acs.college_id = :collegeId
           AND pr.is_active = 1`,
        replacements
      ),

      query(
        `SELECT sem.id, sem.program_id,
                sem.year_number,
                sem.semester_number,
                sem.semester_name
         FROM semesters sem
         INNER JOIN degree_programs p
           ON p.id = sem.program_id
         WHERE p.college_id = :collegeId
           AND p.is_active = 1
           AND sem.is_active = 1
         ORDER BY sem.program_id,
                  sem.year_number,
                  sem.semester_number`,
        replacements
      ),

      query(
        `SELECT sub.id, sub.semester_id,
                sub.subject_code,
                sub.subject_name,
                sub.subject_type
         FROM subjects sub
         INNER JOIN semesters sem
           ON sem.id = sub.semester_id
         INNER JOIN degree_programs p
           ON p.id = sem.program_id
         WHERE p.college_id = :collegeId
           AND p.is_active = 1
           AND sem.is_active = 1
           AND sub.is_active = 1
         ORDER BY sub.subject_code`,
        replacements
      ),

      query(
        `SELECT id, type_name
         FROM subject_types
         WHERE college_id = :collegeId
           AND is_active = 1
         ORDER BY type_name`,
        replacements
      ),

      query(
        `SELECT id, exam_name, exam_code
         FROM exam_types
         WHERE college_id = :collegeId
           AND is_active = 1
         ORDER BY display_order, exam_name`,
        replacements
      ),

      query(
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
            sub.subject_code,
            sub.subject_name,
            sub.subject_type,
            et.exam_name,
            sem.year_number,
            sem.semester_number
         FROM exam_assessments ea
         INNER JOIN degree_programs p
           ON p.id = ea.program_id
           AND p.college_id = :collegeId
         INNER JOIN semesters sem
           ON sem.id = ea.semester_id
           AND sem.program_id = p.id
         INNER JOIN subjects sub
           ON sub.id = ea.subject_id
           AND sub.semester_id = sem.id
         INNER JOIN exam_types et
           ON et.id = ea.exam_type_id
           AND et.college_id = :collegeId
         INNER JOIN academic_regulations r
           ON r.id = ea.regulation_id
           AND r.college_id = :collegeId
         INNER JOIN academic_sessions acs
           ON acs.id = ea.academic_session_id
           AND acs.college_id = :collegeId
         WHERE ea.college_id = :collegeId
           AND ea.is_active = 1
           AND p.is_active = 1
           AND sem.is_active = 1
           AND sub.is_active = 1
           AND et.is_active = 1
           AND r.is_active = 1
           AND acs.is_active = 1
         ORDER BY sem.semester_number,
                  sub.subject_code,
                  ea.id`,
        replacements
      ),

      query(
        `SELECT
            h.program_id,
            h.regulation_id,
            h.academic_session_id,
            h.semester_id,
            sem.year_number,
            sem.semester_number,
            COUNT(DISTINCT s.id) AS total_students
         FROM student_academic_history h
         INNER JOIN students s
           ON s.id = h.student_id
           AND s.college_id = :collegeId
           AND s.program_id = h.program_id
         INNER JOIN semesters sem
           ON sem.id = h.semester_id
           AND sem.program_id = h.program_id
         INNER JOIN degree_programs p
           ON p.id = h.program_id
           AND p.college_id = :collegeId
         WHERE h.enrollment_status = 'ENROLLED'
           AND s.is_active = 1
           AND s.status = 'ACTIVE'
         GROUP BY
            h.program_id,
            h.regulation_id,
            h.academic_session_id,
            h.semester_id,
            sem.year_number,
            sem.semester_number
         ORDER BY h.program_id,
                  sem.year_number,
                  sem.semester_number`,
        replacements
      ),
    ]);

    return res.json({
      success: true,
      data: {
        programs,
        sessions,
        regulations,
        programRegulations,
        semesters,
        subjects,
        subjectTypes,
        examTypes,
        assessments,
        enrollments,
      },
    });
  } catch (error) {
    next(error);
  }
});

// ============================================================
// MULTI-SUBJECT EXCEL BULK MARKS UPLOAD
// ============================================================

const excelUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (req, file, callback) => {
    if (!file.originalname.toLowerCase().endsWith(".xlsx")) {
      return callback(new Error("Only .xlsx files are allowed"));
    }

    callback(null, true);
  },
}).single("file");

function excelError(message, status = 400) {
  const error = new Error(message);
  error.statusCode = status;
  return error;
}

function excelStudentName(student) {
  return [student.first_name, student.last_name]
    .filter(Boolean)
    .join(" ");
}

function parseAssessmentIds(value) {
  const ids = String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  if (!ids.length || ids.some((id) => !validId(id))) {
    throw excelError("Select valid assessments");
  }

  const unique = [...new Set(ids.map(Number))];

  if (unique.length > 100) {
    throw excelError("Select a maximum of 100 assessments");
  }

  return unique.sort((a, b) => a - b);
}

// ============================================================
// GET SELECTED ASSESSMENTS AND ELIGIBLE STUDENTS
// ============================================================

async function getExcelContext(
  req,
  rawIds,
  transaction = null,
  lock = false
) {
  const collegeId = await adminCollege(req, transaction);

  if (!collegeId) {
    throw excelError("Admin access denied", 403);
  }

  const ids = parseAssessmentIds(rawIds);

  const assessments = [];

  for (const id of ids) {
    const assessment = await getAssessment(
      id,
      collegeId,
      transaction,
      lock
    );

    if (!assessment) {
      throw excelError(`Assessment ${id} not found`, 404);
    }

    if (assessment.publication_status !== "DRAFT") {
      throw excelError(
        `${assessment.assessment_name} is published or not editable`,
        409
      );
    }

    const maximum = Number(assessment.maximum_marks);

    const minimum =
      assessment.minimum_pass_marks === null
        ? null
        : Number(assessment.minimum_pass_marks);

    if (
      !Number.isFinite(maximum) ||
      maximum <= 0 ||
      minimum === null ||
      !Number.isFinite(minimum) ||
      minimum < 0 ||
      minimum > maximum
    ) {
      throw excelError(
        `Invalid marks configuration for ${assessment.assessment_name}`
      );
    }

    const [details] = await query(
      `SELECT
          sub.subject_code,
          sub.subject_name,
          sub.subject_type,
          et.exam_name,
          et.exam_code,
          sem.year_number,
          sem.semester_number,
          p.program_name,
          p.program_code,
          acs.session_name,
          ar.regulation_code
       FROM subjects sub
       INNER JOIN semesters sem
         ON sem.id = sub.semester_id
       INNER JOIN degree_programs p
         ON p.id = sem.program_id
       INNER JOIN exam_types et
         ON et.id = :examTypeId
       INNER JOIN academic_sessions acs
         ON acs.id = :sessionId
       INNER JOIN academic_regulations ar
         ON ar.id = :regulationId
       WHERE sub.id = :subjectId
         AND p.college_id = :collegeId
         AND et.college_id = :collegeId
         AND acs.college_id = :collegeId
         AND ar.college_id = :collegeId
         AND sub.is_active = 1
         AND sem.is_active = 1
         AND p.is_active = 1
         AND et.is_active = 1
         AND acs.is_active = 1
         AND ar.is_active = 1
       LIMIT 1`,
      {
        subjectId: assessment.subject_id,
        examTypeId: assessment.exam_type_id,
        sessionId: assessment.academic_session_id,
        regulationId: assessment.regulation_id,
        collegeId,
      },
      transaction
    );

    if (!details) {
      throw excelError(
        `Academic configuration is inactive for assessment ${id}`
      );
    }

    assessments.push({
      ...assessment,
      ...details,
      maximum_marks: maximum,
      minimum_pass_marks: minimum,

      // Unique assessment ID prevents duplicate subject-code issues
      excel_column: `${details.subject_code} [A${id}]`,
    });
  }

  const first = assessments[0];

  const scopeFields = [
    "program_id",
    "regulation_id",
    "academic_session_id",
    "semester_id",
    "exam_type_id",
  ];

  for (const assessment of assessments) {
    const matches = scopeFields.every(
      (field) =>
        String(assessment[field]) === String(first[field])
    );

    if (!matches) {
      throw excelError(
        "All assessments must belong to the same program, regulation, session, semester and examination"
      );
    }
  }

  const subjectIds = assessments.map(
    (assessment) => String(assessment.subject_id)
  );

  if (new Set(subjectIds).size !== subjectIds.length) {
    throw excelError(
      "Multiple assessments exist for the same subject. Select only one assessment per subject."
    );
  }

  const students = await eligibleStudents(
    first,
    collegeId,
    transaction
  );

  if (!students.length) {
    throw excelError(
      "No eligible students found for the selected academic configuration",
      422
    );
  }

  return {
    collegeId,
    assessments,
    students,
    first,
  };
}

// ============================================================
// GET EXISTING DRAFT MARKS
// ============================================================

async function getExistingExcelMarks(context, transaction) {
  const assessmentIds = context.assessments.map(
    (assessment) => assessment.id
  );

  const studentIds = context.students.map(
    (student) => student.student_id
  );

  const records = await query(
    `SELECT
        student_id,
        assessment_id,
        marks_obtained,
        result_status
     FROM student_assessment_marks
     WHERE assessment_id IN (:assessmentIds)
       AND student_id IN (:studentIds)`,
    {
      assessmentIds,
      studentIds,
    },
    transaction
  );

  return new Map(
    records.map((record) => [
      `${record.student_id}:${record.assessment_id}`,
      record,
    ])
  );
}

// ============================================================
// DOWNLOAD EXCEL TEMPLATE
// ============================================================

router.get("/excel/template", async (req, res, next) => {
  try {
    const context = await getExcelContext(
      req,
      req.query.assessment_ids
    );

    const {
      assessments,
      students,
      first,
    } = context;

    const existing = await getExistingExcelMarks(context);

    const headers = [
      "Registration Number",
      "Roll Number",
      "Student Name",
      ...assessments.map((item) => item.excel_column),
    ];

    const marksRows = [
      headers,

      ...students.map((student) => [
        String(student.registration_number),
        String(student.roll_number),
        excelStudentName(student),

        ...assessments.map((assessment) => {
          const record = existing.get(
            `${student.student_id}:${assessment.id}`
          );

          if (!record) return "";

          if (record.result_status === "ABSENT") {
            return "AB";
          }

          return record.marks_obtained === null
            ? ""
            : Number(record.marks_obtained);
        }),
      ]),
    ];

    const subjectRows = [
      [
        "Assessment ID",
        "Subject Code",
        "Subject Name",
        "Subject Type",
        "Examination",
        "Maximum Marks",
        "Minimum Pass Marks",
        "Excel Column",
      ],

      ...assessments.map((assessment) => [
        assessment.id,
        assessment.subject_code,
        assessment.subject_name,
        assessment.subject_type,
        assessment.exam_name,
        assessment.maximum_marks,
        assessment.minimum_pass_marks,
        assessment.excel_column,
      ]),
    ];

    const instructionRows = [
      ["MVN JS & RVR COLLEGE"],
      ["BULK STUDENT MARKS UPLOAD"],
      [],
      ["Program", first.program_name],
      ["Academic Session", first.session_name],
      ["Regulation", first.regulation_code],
      ["Year", first.year_number],
      ["Semester", first.semester_number],
      ["Examination", first.exam_name],
      ["Total Students", students.length],
      ["Total Assessments", assessments.length],
      [],
      ["INSTRUCTIONS"],
      ["1. Enter marks only in the assessment columns."],
      ["2. Do not modify registration numbers."],
      ["3. Do not rename worksheets or column headings."],
      ["4. Enter AB for absent students."],
      ["5. Enter 0 for zero marks."],
      ["6. Blank cells are skipped, not treated as zero."],
      ["7. Maximum marks differ by assessment."],
      ["8. Existing draft marks are pre-filled."],
      ["9. Save the file in .xlsx format."],
      ["10. Validate and preview before importing."],
    ];

    const workbook = XLSX.utils.book_new();

    const marksSheet = XLSX.utils.aoa_to_sheet(marksRows);

    marksSheet["!cols"] = [
      { wch: 24 },
      { wch: 20 },
      { wch: 30 },

      ...assessments.map(() => ({
        wch: 23,
      })),
    ];

    marksSheet["!autofilter"] = {
      ref: XLSX.utils.encode_range({
        s: { r: 0, c: 0 },
        e: {
          r: marksRows.length - 1,
          c: headers.length - 1,
        },
      }),
    };

    const subjectsSheet =
      XLSX.utils.aoa_to_sheet(subjectRows);

    subjectsSheet["!cols"] = [
      { wch: 18 },
      { wch: 18 },
      { wch: 35 },
      { wch: 18 },
      { wch: 22 },
      { wch: 18 },
      { wch: 22 },
      { wch: 25 },
    ];

    const instructionsSheet =
      XLSX.utils.aoa_to_sheet(instructionRows);

    instructionsSheet["!cols"] = [
      { wch: 65 },
      { wch: 35 },
    ];

    XLSX.utils.book_append_sheet(
      workbook,
      marksSheet,
      "Marks"
    );

    XLSX.utils.book_append_sheet(
      workbook,
      subjectsSheet,
      "Subject Details"
    );

    XLSX.utils.book_append_sheet(
      workbook,
      instructionsSheet,
      "Instructions"
    );

    const buffer = XLSX.write(workbook, {
      type: "buffer",
      bookType: "xlsx",
      compression: true,
    });

    const filename =
      `${first.program_code}_` +
      `Year${first.year_number}_` +
      `Sem${first.semester_number}_` +
      `${first.exam_code}_Marks.xlsx`;

    const safeFilename = filename.replace(
      /[^a-zA-Z0-9_.-]/g,
      "_"
    );

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${safeFilename}"`
    );

    res.setHeader("Cache-Control", "no-store");

    return res.send(buffer);
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    next(error);
  }
});

// ============================================================
// VALIDATE EXCEL MARKS
// ============================================================

function validateExcelMarks(buffer, context) {
  let workbook;

  try {
    workbook = XLSX.read(buffer, {
      type: "buffer",
      cellFormula: true,
      cellDates: false,
    });
  } catch {
    throw excelError("Unable to read Excel workbook");
  }

  const sheet = workbook.Sheets["Marks"];

  if (!sheet || !sheet["!ref"]) {
    throw excelError(
      'Excel file must contain a worksheet named "Marks"'
    );
  }

  const range = XLSX.utils.decode_range(sheet["!ref"]);

  if (
    range.e.r > 10000 ||
    range.e.c > 102 ||
    range.s.r !== 0 ||
    range.s.c !== 0
  ) {
    throw excelError("Invalid or oversized worksheet");
  }

  // Reject formulas in uploaded marks
  for (const address of Object.keys(sheet)) {
    if (
      !address.startsWith("!") &&
      sheet[address]?.f
    ) {
      throw excelError(
        `Formula cells are not allowed: ${address}`
      );
    }
  }

  const rows = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    defval: "",
    raw: true,
    blankrows: true,
  });

  if (!rows.length) {
    throw excelError("Excel file is empty");
  }

  const expectedHeaders = [
    "Registration Number",
    "Roll Number",
    "Student Name",
    ...context.assessments.map(
      (assessment) => assessment.excel_column
    ),
  ];

  const actualHeaders = rows[0].map((value) =>
    String(value).trim()
  );

  if (
    actualHeaders.length !== expectedHeaders.length ||
    expectedHeaders.some(
      (header, index) => header !== actualHeaders[index]
    )
  ) {
    throw excelError(
      "Excel columns do not match the selected assessments. Download a fresh template."
    );
  }

  const studentMap = new Map(
    context.students.map((student) => [
      String(student.registration_number).trim(),
      student,
    ])
  );

  const seen = new Set();

  const valid = [];
  const errors = [];

  let skipped = 0;
  let absent = 0;
  let passed = 0;
  let failed = 0;

  rows.slice(1).forEach((row, rowIndex) => {
    const line = rowIndex + 2;

    if (
      !row.some(
        (value) => String(value ?? "").trim() !== ""
      )
    ) {
      return;
    }

    const registration = String(row[0] ?? "").trim();

    if (!registration) {
      errors.push(`Row ${line}: Registration number missing`);
      return;
    }

    if (seen.has(registration)) {
      errors.push(
        `Row ${line}: Duplicate registration ${registration}`
      );
      return;
    }

    seen.add(registration);

    const student = studentMap.get(registration);

    if (!student) {
      errors.push(
        `Row ${line}: Student ${registration} is not eligible`
      );
      return;
    }

    if (
      String(row[1] ?? "").trim() !==
      String(student.roll_number).trim()
    ) {
      errors.push(
        `Row ${line}: Roll number does not match ${registration}`
      );
      return;
    }

    if (
      row
        .slice(expectedHeaders.length)
        .some((value) => String(value ?? "").trim() !== "")
    ) {
      errors.push(`Row ${line}: Unexpected extra columns`);
      return;
    }

    context.assessments.forEach(
      (assessment, assessmentIndex) => {
        const raw = row[assessmentIndex + 3];

        const value = String(raw ?? "").trim();

        const label =
          `Row ${line}, ${assessment.subject_code}`;

        if (value === "") {
          skipped++;
          return;
        }

        let marks = null;
        let status;

        if (
          ["AB", "ABSENT"].includes(value.toUpperCase())
        ) {
          status = "ABSENT";
          absent++;
        } else {
          if (!/^\d+(\.\d{1,2})?$/.test(value)) {
            errors.push(
              `${label}: Enter valid marks or AB`
            );
            return;
          }

          marks = Number(value);

          if (
            !Number.isFinite(marks) ||
            marks < 0 ||
            marks > assessment.maximum_marks
          ) {
            errors.push(
              `${label}: Marks must be between 0 and ${assessment.maximum_marks}`
            );
            return;
          }

          status =
            marks >= assessment.minimum_pass_marks
              ? "PASS"
              : "FAIL";

          if (status === "PASS") {
            passed++;
          } else {
            failed++;
          }
        }

        valid.push({
          student_id: student.student_id,
          registration_number: registration,
          roll_number: student.roll_number,
          student_name: excelStudentName(student),

          assessment_id: assessment.id,
          subject_code: assessment.subject_code,
          subject_name: assessment.subject_name,
          subject_type: assessment.subject_type,

          maximum_marks: assessment.maximum_marks,
          minimum_pass_marks:
            assessment.minimum_pass_marks,

          marks_obtained: marks,
          result_status: status,
        });
      }
    );
  });

  if (!valid.length) {
    errors.push("No valid marks found in the workbook");
  }

  return {
    rows: valid,
    errors,

    summary: {
      eligible_students: context.students.length,
      selected_assessments: context.assessments.length,
      expected_entries:
        context.students.length * context.assessments.length,
      students_in_file: seen.size,
      valid_entries: valid.length,
      skipped_entries: skipped,
      passed,
      failed,
      absent,
      error_count: errors.length,
    },
  };
}

// ============================================================
// PREVIEW AND SAVE EXCEL MARKS
// ============================================================

async function processExcelUpload(req, res, save) {
  let transaction;

  try {
    if (!req.file?.buffer) {
      throw excelError("Please upload an Excel file");
    }

    if (save) {
      transaction = await db.transaction();
    }

    const context = await getExcelContext(
      req,
      req.body.assessment_ids,
      transaction,
      save
    );

    const result = validateExcelMarks(
      req.file.buffer,
      context
    );

    if (result.errors.length) {
      if (transaction) {
        await transaction.rollback();
        transaction = null;
      }

      return res.status(422).json({
        success: false,
        message:
          "Excel validation failed. No marks were saved.",
        data: result,
      });
    }

    if (!save) {
      return res.json({
        success: true,
        data: result,
      });
    }

    // Save all marks in a single database transaction
    for (const row of result.rows) {
      await db.query(
        `INSERT INTO student_assessment_marks
         (
           student_id,
           assessment_id,
           marks_obtained,
           result_status,
           entered_by_id,
           updated_by_id,
           created_at,
           updated_at
         )
         VALUES
         (
           :studentId,
           :assessmentId,
           :marks,
           :status,
           :adminId,
           :adminId,
           NOW(),
           NOW()
         )
         ON DUPLICATE KEY UPDATE
           marks_obtained = VALUES(marks_obtained),
           result_status = VALUES(result_status),
           updated_by_id = VALUES(updated_by_id),
           updated_at = NOW()`,
        {
          replacements: {
            studentId: row.student_id,
            assessmentId: row.assessment_id,
            marks: row.marks_obtained,
            status: row.result_status,
            adminId: req.user.id,
          },
          transaction,
        }
      );
    }

    await transaction.commit();
    transaction = null;

    return res.json({
      success: true,

      message:
        `${result.rows.length} marks saved successfully`,

      data: {
        saved: result.rows.length,
        summary: result.summary,
      },
    });
  } catch (error) {
    if (transaction && !transaction.finished) {
      await transaction.rollback();
    }

    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    throw error;
  }
}

// ============================================================
// EXCEL UPLOAD MIDDLEWARE
// ============================================================

function handleExcelFile(req, res, next) {
  excelUpload(req, res, (error) => {
    if (error) {
      return res.status(400).json({
        success: false,
        message:
          error.code === "LIMIT_FILE_SIZE"
            ? "Excel file must be smaller than 5 MB"
            : error.message,
      });
    }

    next();
  });
}

// ============================================================
// EXCEL PREVIEW API
// ============================================================

router.post(
  "/excel/preview",
  handleExcelFile,
  (req, res, next) => {
    processExcelUpload(req, res, false).catch(next);
  }
);

// ============================================================
// EXCEL IMPORT API
// ============================================================

router.post(
  "/excel/import",
  handleExcelFile,
  (req, res, next) => {
    processExcelUpload(req, res, true).catch(next);
  }
);

module.exports = router;
