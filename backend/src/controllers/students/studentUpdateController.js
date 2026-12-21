const fs = require("fs");
const path = require("path");
const { Op, QueryTypes } = require("sequelize");

const { User, Student } = require("../../models/students");

const uploadDirectory = path.join(
  process.cwd(),
  "uploads",
  "students"
);

// -----------------------------------------
// HELPERS
// -----------------------------------------

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const getAuthenticatedCollegeAdmin = async (req) => {
  const userId =
    req.user?.id ||
    req.user?.userId ||
    req.user?.user_id ||
    req.user?.sub;

  if (!userId) {
    throw createError("Authentication required.", 401);
  }

  const admin = await User.findByPk(userId);

  if (
    !admin ||
    admin.role !== "admin" ||
    !Boolean(Number(admin.is_active)) ||
    String(admin.status).toLowerCase() !== "active"
  ) {
    throw createError(
      "Active administrator access required.",
      403
    );
  }

  if (!admin.college_id) {
    throw createError(
      "College is not assigned to this admin.",
      403
    );
  }

  return admin;
};

const deleteLocalImage = async (imagePath) => {
  if (!imagePath || typeof imagePath !== "string") {
    return;
  }

  let pathname = imagePath;

  try {
    pathname = new URL(imagePath).pathname;
  } catch {
    // Image path may already be relative.
  }

  if (!pathname.startsWith("/uploads/students/")) {
    return;
  }

  const filename = path.basename(pathname);

  if (
    !/^student-[\w.-]+\.(jpg|jpeg|png|webp)$/i.test(
      filename
    )
  ) {
    return;
  }

  try {
    await fs.promises.unlink(
      path.join(uploadDirectory, filename)
    );
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.error("Image cleanup error:", error);
    }
  }
};

const optionalText = (
  value,
  maxLength,
  fieldName
) => {
  if (value === undefined) {
    return undefined;
  }

  const text = String(value ?? "").trim();

  if (text.length > maxLength) {
    throw createError(
      `${fieldName} must not exceed ${maxLength} characters.`
    );
  }

  return text || null;
};

const optionalPhone = (value, fieldName) => {
  const phone = optionalText(value, 20, fieldName);

  if (phone && !/^[0-9]{10}$/.test(phone)) {
    throw createError(
      `${fieldName} must be a valid 10-digit number.`
    );
  }

  return phone;
};

const validateDate = (value) => {
  if (value === undefined) {
    return undefined;
  }

  if (!value) {
    return null;
  }

  const text = String(value).trim();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    throw createError(
      "Date of birth must use YYYY-MM-DD format."
    );
  }

  const date = new Date(
    `${text}T00:00:00.000Z`
  );

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== text ||
    date > new Date()
  ) {
    throw createError("Invalid date of birth.");
  }

  return text;
};

// -----------------------------------------
// UPDATE ACADEMIC INFORMATION
// -----------------------------------------

const updateAcademicInformation = async ({
  student,
  body,
  admin,
  transaction,
}) => {
  const db = Student.sequelize;

  const select = (sql, replacements) =>
    db.query(sql, {
      replacements,
      transaction,
      type: QueryTypes.SELECT,
    });

  const execute = (sql, replacements) =>
    db.query(sql, {
      replacements,
      transaction,
    });

  const requiredId = (value, label) => {
    const id = Number(value);

    if (!Number.isSafeInteger(id) || id <= 0) {
      throw createError(`Select a valid ${label}.`);
    }

    return id;
  };

  const updates = {};

  // ==========================================
  // ROLL NUMBER
  // ==========================================

  if (body.roll_number !== undefined) {
    const rollNumber = optionalText(
      body.roll_number,
      50,
      "Roll number"
    );

    if (!rollNumber) {
      throw createError("Roll number is required.");
    }

    const duplicate = await Student.findOne({
      where: {
        college_id: admin.college_id,
        roll_number: rollNumber,
        id: { [Op.ne]: student.id },
      },
      transaction,
    });

    if (duplicate) {
      throw createError(
        "Roll number already exists.",
        409
      );
    }

    updates.roll_number = rollNumber;
  }

  // ==========================================
  // REGISTRATION NUMBER
  // ==========================================

  if (body.registration_number !== undefined) {
    const registrationNumber = optionalText(
      body.registration_number,
      100,
      "Registration number"
    );

    if (!registrationNumber) {
      throw createError(
        "Registration number is required."
      );
    }

    const duplicate = await Student.findOne({
      where: {
        registration_number: registrationNumber,
        id: { [Op.ne]: student.id },
      },
      transaction,
    });

    if (duplicate) {
      throw createError(
        "Registration number already exists.",
        409
      );
    }

    updates.registration_number =
      registrationNumber;
  }

  // ==========================================
  // ADMISSION DATE
  // ==========================================

  if (body.admission_date !== undefined) {
    const admissionDate = String(
      body.admission_date
    ).trim();

    const parsed = new Date(
      `${admissionDate}T00:00:00.000Z`
    );

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(admissionDate) ||
      Number.isNaN(parsed.getTime()) ||
      parsed.toISOString().slice(0, 10) !==
      admissionDate
    ) {
      throw createError("Invalid admission date.");
    }

    updates.admission_date = admissionDate;
  }

  // ==========================================
  // ACADEMIC CONFIGURATION
  // ==========================================

  const academicFields = [
    "department_id",
    "program_id",
    "academic_session_id",
    "regulation_id",
    "semester_id",
    "section_id",
  ];

  const hasAcademicUpdate = academicFields.some(
    (field) => body[field] !== undefined
  );

  if (!hasAcademicUpdate) {
    return updates;
  }

  const departmentId = requiredId(
    body.department_id,
    "department"
  );

  const programId = requiredId(
    body.program_id,
    "degree program"
  );

  const sessionId = requiredId(
    body.academic_session_id,
    "academic session"
  );

  const regulationId = requiredId(
    body.regulation_id,
    "regulation"
  );

  const semesterId = requiredId(
    body.semester_id,
    "semester"
  );

  const sectionId =
    body.section_id === "" ||
      body.section_id === null ||
      body.section_id === undefined
      ? null
      : requiredId(body.section_id, "section");

  const params = {
    collegeId: Number(admin.college_id),
    studentId: Number(student.id),
    departmentId,
    programId,
    sessionId,
    regulationId,
    semesterId,
    sectionId,
  };

  // Lock existing academic history.

  const history = await select(
    `SELECT *
     FROM student_academic_history
     WHERE student_id = :studentId
     ORDER BY id
     FOR UPDATE`,
    params
  );

  const enrolled = history.filter(
    (item) => item.enrollment_status === "ENROLLED"
  );

  if (enrolled.length > 1) {
    throw createError(
      "Multiple active enrollments found. Correct them through Enrollment & Promotion.",
      409
    );
  }

  const currentHistory = enrolled[0] || null;

  const sameId = (a, b) =>
    Number(a || 0) === Number(b || 0);

  const scopeChanged =
    !sameId(student.department_id, departmentId) ||
    !sameId(student.program_id, programId) ||
    !sameId(student.academic_session_id, sessionId) ||
    !sameId(student.regulation_id, regulationId) ||
    !currentHistory ||
    !sameId(currentHistory.semester_id, semesterId) ||
    !sameId(currentHistory.program_id, programId) ||
    !sameId(currentHistory.regulation_id, regulationId) ||
    !sameId(currentHistory.academic_session_id, sessionId);

  const sectionChanged =
    !sameId(student.section_id, sectionId) ||
    (
      currentHistory &&
      !sameId(currentHistory.section_id, sectionId)
    );

  if (!scopeChanged && !sectionChanged) {
    return updates;
  }

  // Validate all academic relationships.

  const matches = await select(
    `SELECT
       p.id AS program_id,
       sem.id AS semester_id,
       sem.year_number,
       sem.semester_number

     FROM degree_programs p

     INNER JOIN departments d
       ON d.id = p.department_id
      AND d.college_id = p.college_id

     INNER JOIN semesters sem
       ON sem.program_id = p.id
      AND sem.id = :semesterId

     INNER JOIN academic_sessions sess
       ON sess.id = :sessionId
      AND sess.college_id = p.college_id

     INNER JOIN academic_regulations reg
       ON reg.id = :regulationId
      AND reg.college_id = p.college_id

     INNER JOIN program_regulations pr
       ON pr.program_id = p.id
      AND pr.regulation_id = reg.id
      AND pr.academic_session_id = sess.id

     WHERE p.id = :programId
       AND p.college_id = :collegeId
       AND d.id = :departmentId
       AND p.is_active = 1
       AND d.is_active = 1
       AND sem.is_active = 1
       AND sess.is_active = 1
       AND reg.is_active = 1
       AND pr.is_active = 1

     LIMIT 1`,
    params
  );

  if (!matches.length) {
    throw createError(
      "Invalid academic configuration. Check program, department, session, regulation and semester mapping."
    );
  }

  const academic = matches[0];

  // Validate section.

  if (sectionId !== null) {
    const sections = await select(
      `SELECT id
       FROM student_sections
       WHERE id = :sectionId
         AND program_id = :programId
         AND college_id = :collegeId
         AND is_active = 1
       LIMIT 1`,
      params
    );

    if (!sections.length) {
      throw createError(
        "Section does not belong to the selected program."
      );
    }
  }

  // ==========================================
  // PROTECT EXISTING ACADEMIC RESULTS
  // ==========================================

  if (scopeChanged) {
    const marks = await select(
      `SELECT id
       FROM student_assessment_marks
       WHERE student_id = :studentId
       LIMIT 1
       FOR UPDATE`,
      params
    );

    if (marks.length) {
      throw createError(
        "This student already has examination records. Academic configuration cannot be changed directly. Use Enrollment & Promotion.",
        409
      );
    }

    if (
      history.length > 1 ||
      history.some(
        (item) =>
          item.enrollment_status !== "ENROLLED"
      )
    ) {
      throw createError(
        "Previous academic history exists. Use Enrollment & Promotion.",
        409
      );
    }

    // Prevent adding students to a published scope.

    const published = await select(
      `SELECT id
       FROM exam_assessments
       WHERE college_id = :collegeId
         AND program_id = :programId
         AND regulation_id = :regulationId
         AND academic_session_id = :sessionId
         AND semester_id = :semesterId
         AND publication_status = 'PUBLISHED'
         AND is_active = 1
       LIMIT 1`,
      params
    );

    if (published.length) {
      throw createError(
        "Results are already published for the selected academic configuration.",
        409
      );
    }

    if (currentHistory) {
      const oldPublished = await select(
        `SELECT id
         FROM exam_assessments
         WHERE college_id = :collegeId
           AND program_id = :oldProgramId
           AND regulation_id = :oldRegulationId
           AND academic_session_id = :oldSessionId
           AND semester_id = :oldSemesterId
           AND publication_status = 'PUBLISHED'
           AND is_active = 1
         LIMIT 1`,
        {
          ...params,
          oldProgramId: currentHistory.program_id,
          oldRegulationId: currentHistory.regulation_id,
          oldSessionId: currentHistory.academic_session_id,
          oldSemesterId: currentHistory.semester_id,
        }
      );

      if (oldPublished.length) {
        throw createError(
          "Results have already been published for the existing enrollment.",
          409
        );
      }
    }
  }

  // ==========================================
  // SYNCHRONIZE ACADEMIC HISTORY
  // ==========================================

  if (currentHistory) {
    if (scopeChanged) {
      await execute(
        `UPDATE student_academic_history
         SET program_id = :programId,
             regulation_id = :regulationId,
             academic_session_id = :sessionId,
             semester_id = :semesterId,
             section_id = :sectionId,
             updated_at = NOW()
         WHERE id = :historyId
           AND student_id = :studentId`,
        {
          ...params,
          historyId: currentHistory.id,
        }
      );
    } else if (sectionChanged) {
      await execute(
        `UPDATE student_academic_history
         SET section_id = :sectionId,
             updated_at = NOW()
         WHERE id = :historyId
           AND student_id = :studentId`,
        {
          ...params,
          historyId: currentHistory.id,
        }
      );
    }
  } else {
    await execute(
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
         approved_by_id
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
         CURDATE(),
         :adminId
       )`,
      {
        ...params,
        adminId: admin.id,
      }
    );
  }

  // Student year and semester are derived
  // from the selected semester record.

  return {
    ...updates,

    department_id: departmentId,
    program_id: programId,
    academic_session_id: sessionId,
    regulation_id: regulationId,
    section_id: sectionId,

    current_year: academic.year_number,
    current_semester: academic.semester_number,
  };
};

// -----------------------------------------
// UPDATE STUDENT
// PUT /api/students/:id
// -----------------------------------------

const updateStudent = async (req, res) => {
  let transaction;
  let committed = false;

  try {
    const studentId = Number(req.params.id);

    if (
      !Number.isSafeInteger(studentId) ||
      studentId <= 0
    ) {
      throw createError("Invalid student ID.");
    }

    const admin =
      await getAuthenticatedCollegeAdmin(req);

    const body = req.body || {};

    // Added email validation
    const email =
      body.email === undefined
        ? undefined
        : String(body.email).trim().toLowerCase();

    if (
      email !== undefined &&
      (
        email.length > 150 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      )
    ) {
      throw createError("Enter a valid email address.");
    }

    // Added gender validation
    const gender =
      body.gender === undefined
        ? undefined
        : String(body.gender).trim().toUpperCase();

    if (
      gender !== undefined &&
      !["", "MALE", "FEMALE", "OTHER"].includes(gender)
    ) {
      throw createError("Invalid gender.");
    }

    const firstName = String(
      body.first_name ?? ""
    ).trim();

    const lastName = String(
      body.last_name ?? ""
    ).trim();

    if (!firstName || !lastName) {
      throw createError(
        "First name and last name are required."
      );
    }

    if (
      firstName.length > 100 ||
      lastName.length > 100
    ) {
      throw createError(
        "Names must not exceed 100 characters."
      );
    }

    const fields = {
      phone: optionalPhone(
        body.phone,
        "Phone"
      ),
      apaar_id: optionalText(
        body.apaar_id,
        50,
        "APAAR ID"
      ),
      date_of_birth: validateDate(
        body.date_of_birth
      ),

      father_name: optionalText(
        body.father_name,
        100,
        "Father's name"
      ),

      mother_name: optionalText(
        body.mother_name,
        100,
        "Mother's name"
      ),

      guardian_phone: optionalPhone(
        body.guardian_phone,
        "Guardian phone"
      ),

      emergency_contact: optionalPhone(
        body.emergency_contact,
        "Emergency contact"
      ),

      address: optionalText(
        body.address,
        1000,
        "Address"
      ),

      // Added gender field
      gender:
        gender === undefined
          ? undefined
          : gender || null,
    };

    transaction =
      await Student.sequelize.transaction();

    // Added lock: transaction.LOCK.UPDATE
    const student = await Student.findOne({
      where: {
        id: studentId,
        college_id: admin.college_id,
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!student) {
      throw createError(
        "Student not found in your college.",
        404
      );
    }

    const user = await User.findOne({
      where: {
        id: student.user_id,
        college_id: admin.college_id,
      },
      transaction,
    });

    if (!user) {
      throw createError(
        "Student user account not found.",
        404
      );
    }

    // Added email uniqueness check
    if (email !== undefined) {
      const existingEmail = await User.findOne({
        where: {
          email,
          id: {
            [Op.ne]: user.id,
          },
        },
        transaction,
      });

      if (existingEmail) {
        throw createError(
          "This email address is already registered.",
          409
        );
      }
    }

    const fullName =
      `${firstName} ${lastName}`;

    const oldProfileImage =
      user.profile_image;

    const newProfileImage = req.file
      ? `/uploads/students/${req.file.filename}`
      : oldProfileImage;

    const studentUpdates = {
      first_name: firstName,
      last_name: lastName,
    };

    // Update only fields supplied by the client.
    // This prevents older clients from clearing
    // information that they do not send.
    for (const [key, value] of Object.entries(fields)) {
      if (value !== undefined) {
        studentUpdates[key] = value;
      }
    }

    // Added updateAcademicInformation
    const academicUpdates =
      await updateAcademicInformation({
        student,
        body,
        admin,
        transaction,
      });

    // Merged studentUpdates and academicUpdates
    await student.update(
      {
        ...studentUpdates,
        ...academicUpdates,
      },
      { transaction }
    );

    // Replaced user update logic to include email
    const userUpdates = {
      name: fullName,
      profile_image: newProfileImage,
    };

    if (email !== undefined && email !== user.email) {
      userUpdates.email = email;
      userUpdates.email_verified = false;
    }

    await user.update(userUpdates, {
      transaction,
    });

    await transaction.commit();
    committed = true;

    // Remove old image only after DB commit.
    if (
      req.file &&
      oldProfileImage &&
      oldProfileImage !== newProfileImage
    ) {
      await deleteLocalImage(oldProfileImage);
    }

    return res.status(200).json({
      success: true,
      message: "Student updated successfully.",
      data: {
        id: student.id,
        user_id: student.user_id,

        first_name: student.first_name,
        last_name: student.last_name,
        full_name: fullName,

        roll_number: student.roll_number,
        registration_number:
          student.registration_number,
          apaar_id: student.apaar_id,

        phone: student.phone,
        date_of_birth: student.date_of_birth,

        father_name: student.father_name,
        mother_name: student.mother_name,
        guardian_phone: student.guardian_phone,
        emergency_contact:
          student.emergency_contact,
        address: student.address,

        profile_image: newProfileImage,

        // Added new fields to response
        email: user.email,
        gender: student.gender,
        admission_date: student.admission_date,

        // Added new academic fields to response
        department_id: student.department_id,
        program_id: student.program_id,
        academic_session_id: student.academic_session_id,
        regulation_id: student.regulation_id,
        section_id: student.section_id,
        current_year: student.current_year,
        current_semester: student.current_semester,
        status: student.status,
      },
    });
  } catch (error) {
    if (transaction && !transaction.finished) {
      try {
        await transaction.rollback();
      } catch (rollbackError) {
        console.error(
          "Rollback error:",
          rollbackError
        );
      }
    }

    if (req.file && !committed) {
      await deleteLocalImage(
        `/uploads/students/${req.file.filename}`
      );
    }

    // Added unique constraint error handling
    if (error.name === "SequelizeUniqueConstraintError") {
      return res.status(409).json({
        success: false,
        message: "The email address or another unique field is already registered.",
      });
    }

    console.error(
      "Update Student Error:",
      error
    );

    return res.status(
      error.statusCode || 500
    ).json({
      success: false,

      message: error.statusCode
        ? error.message
        : "Unable to update student.",

      ...(process.env.NODE_ENV === "development"
        ? { error: error.message }
        : {}),
    });
  }
};

module.exports = {
  updateStudent,
};