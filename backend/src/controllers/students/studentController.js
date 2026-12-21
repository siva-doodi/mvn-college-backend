
const { QueryTypes } = require("sequelize");

const {
  Student,
  User,
} = require("../../models/students");

const db = Student.sequelize;

const getStudents = async (req, res) => {
  try {
    const adminId =
      req.user?.id ||
      req.user?.userId ||
      req.user?.user_id ||
      req.user?.sub;

    if (!adminId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const admin = await User.findByPk(adminId);

    if (
      !admin ||
      admin.role !== "admin" ||
      !Boolean(Number(admin.is_active)) ||
      String(admin.status).toLowerCase() !== "active" ||
      !admin.college_id
    ) {
      return res.status(403).json({
        success: false,
        message: "Administrator access denied.",
      });
    }

    const {
      search = "",
      department_id,
      year,
      semester,
      page = 1,
      limit = 10,
    } = req.query;

    const pageNumber = Math.max(
      parseInt(page, 10) || 1,
      1
    );

    const limitNumber = Math.min(
      Math.max(parseInt(limit, 10) || 10, 1),
      100
    );

    const offset = (pageNumber - 1) * limitNumber;

    const conditions = [
      "s.college_id = :collegeId",
      "s.is_active = 1",
    ];

    const replacements = {
      collegeId: admin.college_id,
      limit: limitNumber,
      offset,
    };

    // SEARCH

    const searchText = String(search).trim();

    if (searchText) {
      conditions.push(`
        (
          s.first_name LIKE :search
          OR s.last_name LIKE :search
          OR CONCAT_WS(' ', s.first_name, s.last_name)
             LIKE :search
          OR s.roll_number LIKE :search
          OR s.registration_number LIKE :search
          OR s.phone LIKE :search
          OR u.email LIKE :search
        )
      `);

      replacements.search = `%${searchText}%`;
    }

    // DYNAMIC FILTERS

    const filters = [
      ["department_id", department_id],
      ["current_year", year],
      ["current_semester", semester],
    ];

    for (const [field, value] of filters) {
      if (value === undefined || value === "") {
        continue;
      }

      const number = Number(value);

      if (!Number.isSafeInteger(number) || number <= 0) {
        return res.status(400).json({
          success: false,
          message: `Invalid ${field}`,
        });
      }

      conditions.push(`s.${field} = :${field}`);
      replacements[field] = number;
    }

    const whereSQL = conditions.join(" AND ");

    // COUNT STUDENTS

    const countRows = await db.query(
      `
      SELECT COUNT(*) AS total
      FROM students s
      LEFT JOIN users u
        ON u.id = s.user_id
        AND u.college_id = s.college_id
      WHERE ${whereSQL}
      `,
      {
        replacements,
        type: QueryTypes.SELECT,
      }
    );

    const count = Number(countRows[0]?.total || 0);

    // FETCH COMPLETE STUDENT INFORMATION

    const rows = await db.query(
      `
      SELECT
        s.id,
        s.user_id,
        s.first_name,
        s.last_name,

        CONCAT_WS(
          ' ',
          s.first_name,
          s.last_name
        ) AS full_name,

        u.email,
        u.profile_image,

        s.roll_number,
        s.registration_number,
        s.apaar_id,

        s.department_id,
        d.name AS department,
        d.name AS department_name,
        d.department_code,

        s.program_id,
        p.program_name,
        p.program_code,

        s.academic_session_id,
        sess.session_name,

        s.regulation_id,
        reg.regulation_code,
        reg.regulation_name,

        s.section_id,
        sec.section_name,

        s.current_year,
        s.current_semester,

        sem.id AS semester_id,
        sem.semester_name,

        s.admission_date,
        s.status,

        h.id AS history_id,
        h.enrollment_status,
        h.promotion_status,

        s.phone,
        s.date_of_birth,
        s.gender,

        s.father_name,
        s.mother_name,
        s.guardian_phone,
        s.emergency_contact,
        s.address,
        s.apaar_id
        

      FROM students s

      LEFT JOIN users u
        ON u.id = s.user_id
        AND u.college_id = s.college_id

      LEFT JOIN departments d
        ON d.id = s.department_id
        AND d.college_id = s.college_id

      LEFT JOIN degree_programs p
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
        ON sem.id = (
          SELECT MAX(sm.id)
          FROM semesters sm
          WHERE sm.program_id = s.program_id
            AND sm.semester_number = s.current_semester
            AND sm.year_number = s.current_year
        )

      LEFT JOIN student_academic_history h
        ON h.id = (
          SELECT MAX(sh.id)
          FROM student_academic_history sh
          WHERE sh.student_id = s.id
            AND sh.program_id = s.program_id
            AND sh.academic_session_id = s.academic_session_id
            AND sh.regulation_id <=> s.regulation_id
            AND sh.semester_id = sem.id
        )

      WHERE ${whereSQL}

      ORDER BY s.id DESC

      LIMIT :limit OFFSET :offset
      `,
      {
        replacements,
        type: QueryTypes.SELECT,
      }
    );

    // SUPPORT BOTH FRONTEND DATA FORMATS

    const students = rows.map((student) => ({
      ...student,

      email: student.email || "",
      phone: student.phone || "",
      father_name: student.father_name || "",
      mother_name: student.mother_name || "",
      guardian_phone: student.guardian_phone || "",
      emergency_contact: student.emergency_contact || "",
      address: student.address || "",

      academic: {
        department_id: student.department_id,
        department_name: student.department_name,

        program_id: student.program_id,
        program_name: student.program_name,

        academic_session_id:
          student.academic_session_id,

        session_name: student.session_name,

        regulation_id: student.regulation_id,
        regulation_code: student.regulation_code,
        regulation_name: student.regulation_name,

        section_id: student.section_id,
        section_name: student.section_name,

        semester_id: student.semester_id,
        semester_name: student.semester_name,

        current_year: student.current_year,
        current_semester: student.current_semester,

        history_id: student.history_id,
        enrollment_status: student.enrollment_status,
        promotion_status: student.promotion_status,
      },
    }));

    // DEPARTMENT FILTER OPTIONS

    const departments = await db.query(
      `
      SELECT id, name, department_code
      FROM departments
      WHERE college_id = :collegeId
        AND is_active = 1
      ORDER BY name ASC
      `,
      {
        replacements: {
          collegeId: admin.college_id,
        },
        type: QueryTypes.SELECT,
      }
    );

    // YEAR FILTER OPTIONS

    const years = await db.query(
      `
      SELECT DISTINCT current_year
      FROM students
      WHERE college_id = :collegeId
        AND is_active = 1
        AND current_year IS NOT NULL
      ORDER BY current_year ASC
      `,
      {
        replacements: {
          collegeId: admin.college_id,
        },
        type: QueryTypes.SELECT,
      }
    );

    const formattedYears = years.map((item) => ({
      id: item.current_year,
      name: `Year ${item.current_year}`,
    }));

    const totalPages = Math.ceil(count / limitNumber);

    return res.status(200).json({
      success: true,
      message: "Students fetched successfully",

      filters: {
        departments,
        years: formattedYears,
      },

      pagination: {
        totalRecords: count,
        currentPage: pageNumber,
        limit: limitNumber,
        totalPages,
        hasNextPage: pageNumber < totalPages,
        hasPreviousPage: pageNumber > 1,
      },

      data: students,
    });
  } catch (error) {
    console.error("Get Students Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch students",
      ...(process.env.NODE_ENV === "development"
        ? { error: error.message }
        : {}),
    });
  }
};

module.exports = {
  getStudents,
};
