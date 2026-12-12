const XLSX = require("xlsx");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const {
  Op,
  fn,
  col,
  where,
  QueryTypes,
} = require("sequelize");

const {
  User,
  Student,
  Department,
  DegreeProgram,
  AcademicSession,
} = require("../../models/students");

const {
  downloadStudentTemplate,
} = require("./studentTemplateController");

const db = Student.sequelize;

// ---------------------------------------------
// HELPERS
// ---------------------------------------------

const clean = (value) => String(value ?? "").trim();

const normalizeDate = (value) => {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }

  if (typeof value === "number") {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (!parsed) return null;

    return [
      parsed.y,
      String(parsed.m).padStart(2, "0"),
      String(parsed.d).padStart(2, "0"),
    ].join("-");
  }

  const text = clean(value);

  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return text;
  }

  const match = text.match(/^(\d{2})-(\d{2})-(\d{4})$/);

  if (match) {
    return `${match[3]}-${match[2]}-${match[1]}`;
  }

  return null;
};

const validDate = (value) => {
  if (!value) return false;

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
};

const makeError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// ---------------------------------------------
// AUTHENTICATED COLLEGE ADMIN
// ---------------------------------------------

const getAuthenticatedCollegeAdmin = async (req) => {
  const userId =
    req.user?.id ||
    req.user?.userId ||
    req.user?.user_id ||
    req.user?.sub;

  if (!userId) {
    throw makeError(
      "Authenticated user ID not found",
      401
    );
  }

  const admin = await User.findByPk(userId);

  if (
    !admin ||
    admin.role !== "admin" ||
    !admin.is_active ||
    admin.status !== "active"
  ) {
    throw makeError(
      "Active college administrator required",
      403
    );
  }

  if (!admin.college_id) {
    throw makeError(
      "No college assigned to administrator"
    );
  }

  return admin;
};

// ---------------------------------------------
// VALIDATE STUDENT DATA
// ---------------------------------------------

const validateStudent = (data) => {
  const errors = [];

  const required = [
    "first_name",
    "last_name",
    "email",
    "department_name",
    "program_name",
    "academic_session",
    "roll_number",
    "registration_number",
    "admission_date",
    "current_year",
    "current_semester",
  ];

  for (const field of required) {
    if (!clean(data[field])) {
      errors.push(`${field} is required`);
    }
  }

  if (
    data.email &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)
  ) {
    errors.push("Invalid email address");
  }

  for (const field of ["current_year", "current_semester"]) {
    const value = Number(data[field]);

    if (
      !Number.isSafeInteger(value) ||
      value < 1
    ) {
      errors.push(
        `${field} must be a positive integer`
      );
    }
  }

  if (
    data.admission_date &&
    !validDate(data.admission_date)
  ) {
    errors.push(
      "Invalid admission_date. Use YYYY-MM-DD"
    );
  }

  if (
    data.date_of_birth &&
    !validDate(data.date_of_birth)
  ) {
    errors.push(
      "Invalid date_of_birth. Use YYYY-MM-DD"
    );
  }

  const fieldLimits = {
    first_name: 100,
    last_name: 100,
    roll_number: 50,
    registration_number: 100,
    gender: 20,
    phone: 20,
    father_name: 150,
    mother_name: 150,
    guardian_phone: 20,
    emergency_contact: 20,
  };

  for (const [field, maxLength] of Object.entries(fieldLimits)) {
    if (clean(data[field]).length > maxLength) {
      errors.push(
        `${field} cannot exceed ${maxLength} characters`
      );
    }
  }

  return errors;
};

// ---------------------------------------------
// RESOLVE PROGRAM, SESSION, SEMESTER,
// REGULATION AND ACADEMIC CONFIGURATION
// ---------------------------------------------

const resolveAcademicDetails = async (
  data,
  collegeId,
  transaction
) => {
  const departmentName = clean(data.department_name);
  const programName = clean(data.program_name);
  const sessionName = clean(data.academic_session);

  const department = await Department.findOne({
    where: {
      college_id: collegeId,
      is_active: true,
      [Op.and]: [
        where(
          fn("LOWER", col("name")),
          departmentName.toLowerCase()
        ),
      ],
    },
    transaction,
  });

  if (!department) {
    throw makeError(
      `Department not found: ${departmentName}`
    );
  }

  const program = await DegreeProgram.findOne({
    where: {
      college_id: collegeId,
      department_id: department.id,
      is_active: true,
      [Op.and]: [
        where(
          fn("LOWER", col("program_name")),
          programName.toLowerCase()
        ),
      ],
    },
    transaction,
  });

  if (!program) {
    throw makeError(
      `Program "${programName}" not found under "${departmentName}"`
    );
  }

  const session = await AcademicSession.findOne({
    where: {
      college_id: collegeId,
      is_active: true,
      [Op.and]: [
        where(
          fn("LOWER", col("session_name")),
          sessionName.toLowerCase()
        ),
      ],
    },
    transaction,
  });

  if (!session) {
    throw makeError(
      `Academic session not found: ${sessionName}`
    );
  }

  const year = Number(data.current_year);
  const semesterNumber = Number(data.current_semester);

  if (year > Number(program.duration_years)) {
    throw makeError(
      `Year ${year} exceeds program duration`
    );
  }

  if (
    semesterNumber >
    Number(program.total_semesters)
  ) {
    throw makeError(
      `Semester ${semesterNumber} exceeds program duration`
    );
  }

  const semesters = await db.query(
    `SELECT id, year_number, semester_number
     FROM semesters
     WHERE program_id = :programId
       AND semester_number = :semesterNumber
       AND is_active = 1
     LIMIT 2`,
    {
      replacements: {
        programId: program.id,
        semesterNumber,
      },
      type: QueryTypes.SELECT,
      transaction,
    }
  );

  if (semesters.length !== 1) {
    throw makeError(
      `Semester ${semesterNumber} is missing or ambiguous for ${programName}`
    );
  }

  const semester = semesters[0];

  if (Number(semester.year_number) !== year) {
    throw makeError(
      `Year ${year} does not match semester ${semesterNumber}`
    );
  }

  const regulations = await db.query(
    `SELECT
        pr.regulation_id,
        ar.regulation_code,
        ar.regulation_name
     FROM program_regulations pr
     INNER JOIN academic_regulations ar
        ON ar.id = pr.regulation_id
     WHERE pr.program_id = :programId
       AND pr.academic_session_id = :sessionId
       AND pr.is_active = 1
       AND ar.college_id = :collegeId
       AND ar.is_active = 1
       AND (
           :regulationCode = ''
           OR LOWER(ar.regulation_code) =
              LOWER(:regulationCode)
       )
     LIMIT 2`,
    {
      replacements: {
        programId: program.id,
        sessionId: session.id,
        collegeId,
        regulationCode: clean(data.regulation_code),
      },
      type: QueryTypes.SELECT,
      transaction,
    }
  );

  if (regulations.length === 0) {
    throw makeError(
      `No active regulation assigned to ${programName} for ${sessionName}`
    );
  }

  if (regulations.length > 1) {
    throw makeError(
      `Multiple active regulations found for ${programName} and ${sessionName}`
    );
  }

  // Resolve section dynamically
  let sectionId = null;
  const sectionName = clean(data.section_name);

  if (sectionName) {
    const sections = await db.query(
      `SELECT id, section_name
       FROM student_sections
       WHERE college_id = :collegeId
         AND program_id = :programId
         AND LOWER(section_name) = LOWER(:sectionName)
         AND is_active = 1
       LIMIT 2`,
      {
        replacements: {
          collegeId,
          programId: program.id,
          sectionName,
        },
        type: QueryTypes.SELECT,
        transaction,
      }
    );

    if (sections.length !== 1) {
      throw makeError(
        `Section "${sectionName}" is invalid for ${programName}`
      );
    }

    sectionId = sections[0].id;
  }

  return {
    department_id: department.id,
    program_id: program.id,
    academic_session_id: session.id,
    semester_id: semester.id,
    regulation_id: regulations[0].regulation_id,
    section_id: sectionId,
  };
};

// ---------------------------------------------
// CHECK DUPLICATES
// ---------------------------------------------

const checkDuplicates = async (
  data,
  transaction
) => {
  const email = clean(data.email).toLowerCase();
  const rollNumber = clean(data.roll_number);
  const registrationNumber = clean(
    data.registration_number
  );

  const existingUser = await User.findOne({
    where: {
      [Op.or]: [
        { email },
        { register_number: registrationNumber },
      ],
    },
    transaction,
  });

  if (existingUser) {
    throw makeError(
      "Email or registration number already exists in users"
    );
  }

  const existingStudent = await Student.findOne({
    where: {
      [Op.or]: [
        { roll_number: rollNumber },
        { registration_number: registrationNumber },
      ],
    },
    transaction,
  });

  if (existingStudent) {
    throw makeError(
      "Roll number or registration number already exists in students"
    );
  }
};

// ---------------------------------------------
// CREATE USER, STUDENT AND ACADEMIC HISTORY
// IN ONE TRANSACTION
// ---------------------------------------------

const createStudent = async (
  data,
  collegeId,
  academicDetails,
  transaction
) => {
  const firstName = clean(data.first_name);
  const lastName = clean(data.last_name);
  const registrationNumber = clean(
    data.registration_number
  );

  // Random password; existing password-setup
  // workflow should handle student access.
  const randomPassword = crypto
    .randomBytes(32)
    .toString("hex");

  const hashedPassword = await bcrypt.hash(
    randomPassword,
    12
  );

  const user = await User.create(
    {
      name: `${firstName} ${lastName}`,
      email: clean(data.email).toLowerCase(),
      register_number: registrationNumber,
      password: hashedPassword,
      role: "student",
      college_id: collegeId,
      status: "active",
      is_active: true,
      email_verified: false,
    },
    { transaction }
  );

  const student = await Student.create(
    {
      user_id: user.id,
      first_name: firstName,
      last_name: lastName,
      college_id: collegeId,
      department_id: academicDetails.department_id,
      program_id: academicDetails.program_id,
      academic_session_id:
        academicDetails.academic_session_id,
      regulation_id: academicDetails.regulation_id,
      section_id: academicDetails.section_id, // Added section_id
      roll_number: clean(data.roll_number),
      registration_number: registrationNumber,
      date_of_birth: data.date_of_birth || null,
      gender: clean(data.gender) || null,
      phone: clean(data.phone) || null,
      admission_date: data.admission_date,
      current_year: Number(data.current_year),
      current_semester: Number(data.current_semester),
      is_active: true,
      status: "ACTIVE",
      father_name: clean(data.father_name) || null,
      mother_name: clean(data.mother_name) || null,
      guardian_phone: clean(data.guardian_phone) || null,
      emergency_contact: clean(data.emergency_contact) || null,
      address: clean(data.address) || null,
    },
    { transaction }
  );

  // Critical: automatically enroll the student.
  // This is required for examination marks entry.
  await db.query(
    `INSERT INTO student_academic_history (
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
       remarks,
       created_at,
       updated_at
     )
     VALUES (
       :studentId,
       :programId,
       :regulationId,
       :sessionId,
       :semesterId,
       :sectionId,
       'ENROLLED',
       'PENDING',
       NOW(),
       NULL,
       'Created by bulk student registration',
       NOW(),
       NOW()
     )`,
    {
      replacements: {
        studentId: student.id,
        programId: academicDetails.program_id,
        regulationId: academicDetails.regulation_id,
        sessionId: academicDetails.academic_session_id,
        semesterId: academicDetails.semester_id,
        sectionId: academicDetails.section_id, // Added sectionId mapping
      },
      transaction,
    }
  );

  return {
    student_id: student.id,
    user_id: user.id,
    name: user.name,
    email: user.email,
    roll_number: student.roll_number,
    registration_number: student.registration_number,
    department_id: academicDetails.department_id,
    program_id: academicDetails.program_id,
    academic_session_id:
      academicDetails.academic_session_id,
    semester_id: academicDetails.semester_id,
    regulation_id: academicDetails.regulation_id,
    enrollment_status: "ENROLLED",
  };
};

// ---------------------------------------------
// BULK REGISTER STUDENTS
// ---------------------------------------------

const bulkRegisterStudents = async (req, res) => {
  try {
    const admin = await getAuthenticatedCollegeAdmin(req);

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select an Excel or CSV file",
      });
    }

    const workbook = XLSX.read(req.file.buffer, {
      type: "buffer",
      cellDates: true,
    });

    const sheetName = workbook.SheetNames[0];

    if (!sheetName) {
      return res.status(400).json({
        success: false,
        message: "No worksheet found",
      });
    }

    const rows = XLSX.utils.sheet_to_json(
      workbook.Sheets[sheetName],
      {
        defval: "",
        raw: true,
      }
    );

    if (!rows.length) {
      return res.status(400).json({
        success: false,
        message: "No student records found",
      });
    }

    if (rows.length > 500) {
      return res.status(400).json({
        success: false,
        message: "Maximum 500 students per upload",
      });
    }

    const results = {
      total_records: rows.length,
      successful_records: 0,
      failed_records: 0,
      successful: [],
      failed: [],
    };

    const seenEmails = new Set();
    const seenRollNumbers = new Set();
    const seenRegistrationNumbers = new Set();

    for (let index = 0; index < rows.length; index++) {
      const rowNumber = index + 2;
      const row = rows[index];

      const data = {
        first_name: clean(row.first_name),
        last_name: clean(row.last_name),
        email: clean(row.email).toLowerCase(),
        phone: clean(row.phone),

        date_of_birth: normalizeDate(row.date_of_birth),
        gender: clean(row.gender),

        department_name: clean(row.department_name),
        program_name: clean(row.program_name),
        academic_session: clean(row.academic_session),

        regulation_code: clean(row.regulation_code),
        section_name: clean(row.section_name),

        roll_number: clean(row.roll_number),
        registration_number: clean(row.registration_number),

        admission_date: normalizeDate(row.admission_date),
        current_year: row.current_year,
        current_semester: row.current_semester,

        father_name: clean(row.father_name),
        mother_name: clean(row.mother_name),
        guardian_phone: clean(row.guardian_phone),
        emergency_contact: clean(row.emergency_contact),
        address: clean(row.address),
      };

      const emailKey = data.email.toLowerCase();
      const rollKey = data.roll_number.toLowerCase();
      const registrationKey =
        data.registration_number.toLowerCase();

      let transaction;

      try {
        const errors = validateStudent(data);

        if (errors.length) {
          throw makeError(errors.join(", "));
        }

        if (
          seenEmails.has(emailKey) ||
          seenRollNumbers.has(rollKey) ||
          seenRegistrationNumbers.has(registrationKey)
        ) {
          throw makeError(
            "Duplicate email, roll number or registration number in uploaded file"
          );
        }

        transaction = await db.transaction();

        const academicDetails =
          await resolveAcademicDetails(
            data,
            admin.college_id,
            transaction
          );

        await checkDuplicates(data, transaction);

        const student = await createStudent(
          data,
          admin.college_id,
          academicDetails,
          transaction
        );

        await transaction.commit();

        seenEmails.add(emailKey);
        seenRollNumbers.add(rollKey);
        seenRegistrationNumbers.add(registrationKey);

        results.successful_records++;
        results.successful.push({
          row: rowNumber,
          ...student,
        });
      } catch (error) {
        if (
          transaction &&
          !transaction.finished
        ) {
          await transaction.rollback();
        }

        results.failed_records++;
        results.failed.push({
          row: rowNumber,
          email: data.email,
          roll_number: data.roll_number,
          registration_number:
            data.registration_number,
          reason: error.message,
        });
      }
    }

    return res.status(200).json({
      success: true,
      message:
        results.failed_records === 0
          ? "All students registered and enrolled successfully"
          : "Bulk upload completed with some failed records",
      data: results,
    });
  } catch (error) {
    console.error(
      "Bulk Student Registration Error:",
      error
    );

    return res
      .status(error.statusCode || 500)
      .json({
        success: false,
        message:
          error.message ||
          "Bulk registration failed",
      });
  }
};

module.exports = {
  bulkRegisterStudents,
  downloadStudentTemplate,
};