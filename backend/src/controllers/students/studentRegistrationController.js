const bcrypt = require("bcryptjs");
const XLSX = require("xlsx");
const { Op, QueryTypes } = require("sequelize");

const {
    User,
    Student,
    Department,
    DegreeProgram,
    AcademicSession,
} = require("../../models/students");

const db = Student.sequelize;

// ========================================================
// COMMON HELPERS
// ========================================================

const clean = (value) => String(value ?? "").trim();

const validId = (value) =>
    Number.isSafeInteger(Number(value)) &&
    Number(value) > 0;

const makeError = (message, statusCode = 400) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

const select = (sql, replacements = {}, transaction) =>
    db.query(sql, {
        replacements,
        type: QueryTypes.SELECT,
        ...(transaction ? { transaction } : {}),
    });

// ========================================================
// DATE NORMALIZATION
// ========================================================

const normalizeDate = (value) => {
    if (value === null || value === undefined || value === "") {
        return null;
    }

    if (value instanceof Date && !Number.isNaN(value.getTime())) {
        return value.toISOString().slice(0, 10);
    }

    if (typeof value === "number") {
        const date = XLSX.SSF.parse_date_code(value);

        if (!date) return null;

        return [
            date.y,
            String(date.m).padStart(2, "0"),
            String(date.d).padStart(2, "0"),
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

const isValidDate = (value) => {
    if (!value) return false;

    const date = new Date(`${value}T00:00:00.000Z`);

    return (
        !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value
    );
};

// ========================================================
// AUTHENTICATED COLLEGE ADMIN
// ========================================================

const getAuthenticatedCollegeAdmin = async (req) => {
    const userId =
        req.user?.id ||
        req.user?.userId ||
        req.user?.user_id ||
        req.user?.sub;

    if (!validId(userId)) {
        throw makeError("Authentication required", 401);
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

    if (!validId(admin.college_id)) {
        throw makeError(
            "No college assigned to administrator",
            403
        );
    }

    return admin;
};

// ========================================================
// NORMALIZE STUDENT INPUT
// ========================================================

const normalizeStudentData = (input = {}, collegeId) => {
    if (
        clean(input.college_id) &&
        Number(input.college_id) !== Number(collegeId)
    ) {
        throw makeError(
            "You cannot register students for another college",
            403
        );
    }

    const admissionDate = normalizeDate(input.admission_date);
    const dateOfBirth = normalizeDate(input.date_of_birth);

    if (
        clean(input.date_of_birth) &&
        !isValidDate(dateOfBirth)
    ) {
        throw makeError("Invalid date_of_birth");
    }

    return {
        first_name: clean(input.first_name),
        last_name: clean(input.last_name),
        email: clean(input.email).toLowerCase(),
        password: String(input.password ?? ""),

        college_id: Number(collegeId),
        department_id: input.department_id,
        program_id: input.program_id,
        academic_session_id: input.academic_session_id,

        regulation_id: clean(input.regulation_id)
            ? input.regulation_id
            : null,

        roll_number: clean(input.roll_number),
        registration_number: clean(input.registration_number),

        date_of_birth: dateOfBirth,
        gender: clean(input.gender) || null,
        phone: clean(input.phone) || null,

        admission_date: admissionDate,
        current_year: input.current_year,
        current_semester: input.current_semester,

        // Added family information fields
        father_name: clean(input.father_name) || null,
        mother_name: clean(input.mother_name) || null,
        guardian_phone: clean(input.guardian_phone) || null,
        emergency_contact: clean(input.emergency_contact) || null,
        address: clean(input.address) || null,
    };
};

// ========================================================
// VALIDATE STUDENT DATA
// ========================================================

const validateStudentData = (data) => {
    const errors = [];

    const requiredFields = [
        "first_name",
        "last_name",
        "email",
        "password",
        "college_id",
        "department_id",
        "program_id",
        "academic_session_id",
        "roll_number",
        "registration_number",
        "admission_date",
        "current_year",
        "current_semester",
    ];

    for (const field of requiredFields) {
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

    if (data.password && data.password.length < 8) {
        errors.push(
            "Password must contain at least 8 characters"
        );
    }

    if (Buffer.byteLength(data.password, "utf8") > 72) {
        errors.push("Password exceeds bcrypt's 72-byte limit");
    }

    const positiveIntegerFields = [
        "college_id",
        "department_id",
        "program_id",
        "academic_session_id",
        "current_year",
        "current_semester",
    ];

    for (const field of positiveIntegerFields) {
        if (!validId(data[field])) {
            errors.push(`${field} must be a positive integer`);
        }
    }

    if (
        data.regulation_id !== null &&
        !validId(data.regulation_id)
    ) {
        errors.push("Invalid regulation_id");
    }

    if (!isValidDate(data.admission_date)) {
        errors.push("Invalid admission_date. Use YYYY-MM-DD");
    }

    if (
        data.date_of_birth &&
        !isValidDate(data.date_of_birth)
    ) {
        errors.push("Invalid date_of_birth. Use YYYY-MM-DD");
    }

    // Extended limits to include family fields
    const limits = {
        first_name: 100,
        last_name: 100,
        roll_number: 50,
        registration_number: 100,
        phone: 20,
        gender: 20,
        father_name: 150,
        mother_name: 150,
        guardian_phone: 20,
        emergency_contact: 20,
    };

    for (const [field, maxLength] of Object.entries(limits)) {
        if (clean(data[field]).length > maxLength) {
            errors.push(
                `${field} cannot exceed ${maxLength} characters`
            );
        }
    }

    return errors;
};

// ========================================================
// DYNAMIC ACADEMIC CONFIGURATION
// ========================================================

const validateAcademicDetails = async (data, transaction) => {
    const collegeId = Number(data.college_id);
    const departmentId = Number(data.department_id);
    const programId = Number(data.program_id);
    const sessionId = Number(data.academic_session_id);

    const currentYear = Number(data.current_year);
    const currentSemester = Number(data.current_semester);

    // Validate department.

    const department = await Department.findOne({
        where: {
            id: departmentId,
            college_id: collegeId,
            is_active: true,
        },
        transaction,
    });

    if (!department) {
        throw makeError(
            "Selected department is invalid for this college"
        );
    }

    // Validate degree program.

    const program = await DegreeProgram.findOne({
        where: {
            id: programId,
            college_id: collegeId,
            department_id: departmentId,
            is_active: true,
        },
        transaction,
    });

    if (!program) {
        throw makeError(
            "Selected degree program is invalid for this department"
        );
    }

    // Validate academic session.

    const session = await AcademicSession.findOne({
        where: {
            id: sessionId,
            college_id: collegeId,
            is_active: true,
        },
        transaction,
    });

    if (!session) {
        throw makeError(
            "Selected academic session is invalid for this college"
        );
    }

    if (currentYear > Number(program.duration_years)) {
        throw makeError(
            "Current year exceeds the program duration"
        );
    }

    if (currentSemester > Number(program.total_semesters)) {
        throw makeError(
            "Current semester exceeds the program semesters"
        );
    }

    // Resolve actual semester from database.

    const semesters = await select(
        `SELECT
            id,
            program_id,
            year_number,
            semester_number,
            semester_name
         FROM semesters
         WHERE program_id = :programId
           AND semester_number = :semesterNumber
           AND is_active = 1
         LIMIT 2`,
        {
            programId,
            semesterNumber: currentSemester,
        },
        transaction
    );

    if (semesters.length === 0) {
        throw makeError(
            `Semester ${currentSemester} is not configured for ${program.program_name}`
        );
    }

    if (semesters.length > 1) {
        throw makeError(
            "Multiple matching semester configurations found"
        );
    }

    const semester = semesters[0];

    if (Number(semester.year_number) !== currentYear) {
        throw makeError(
            `Year ${currentYear} does not match semester ${currentSemester}`
        );
    }

    // Resolve academic regulation dynamically.

    const requestedRegulationId =
        data.regulation_id === null
            ? null
            : Number(data.regulation_id);

    const regulations = await select(
        `SELECT
            pr.id AS mapping_id,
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
               :regulationId IS NULL
               OR pr.regulation_id = :regulationId
           )
         LIMIT 2`,
        {
            programId,
            sessionId,
            collegeId,
            regulationId: requestedRegulationId,
        },
        transaction
    );

    if (!regulations.length) {
        throw makeError(
            `No matching active academic regulation assigned to ${program.program_name} for ${session.session_name}. Configure Program Regulations first.`
        );
    }

    if (regulations.length > 1) {
        throw makeError(
            "Multiple academic regulations are available. Please select a regulation explicitly."
        );
    }

    return {
        department_id: departmentId,
        program_id: programId,
        academic_session_id: sessionId,

        regulation_id: Number(regulations[0].regulation_id),

        semester_id: Number(semester.id),
        current_year: Number(semester.year_number),
        current_semester: Number(semester.semester_number),
    };
};

// ========================================================
// DUPLICATE VALIDATION
// ========================================================

const checkDuplicates = async (data, transaction) => {
    const existingUser = await User.findOne({
        where: {
            [Op.or]: [
                { email: data.email },
                { register_number: data.registration_number },
            ],
        },
        transaction,
    });

    if (existingUser) {
        throw makeError(
            "Email or registration number already exists in users",
            409
        );
    }

    const existingStudent = await Student.findOne({
        where: {
            [Op.or]: [
                { roll_number: data.roll_number },
                {
                    registration_number:
                        data.registration_number,
                },
            ],
        },
        transaction,
    });

    if (existingStudent) {
        throw makeError(
            "Roll number or registration number already exists",
            409
        );
    }
};

// ========================================================
// CREATE USER, STUDENT AND ACADEMIC ENROLLMENT
// ========================================================

const createStudent = async (
    data,
    academicDetails,
    adminId,
    transaction
) => {
    const passwordHash = await bcrypt.hash(
        data.password,
        12
    );

    // Create login account.

    const user = await User.create(
        {
            name: `${data.first_name} ${data.last_name}`,
            email: data.email,

            register_number: data.registration_number,

            password: passwordHash,
            role: "student",
            college_id: Number(data.college_id),
            status: "active",
            is_active: true,
            email_verified: false,
        },
        { transaction }
    );

    // Create student profile.

    const student = await Student.create(
        {
            user_id: user.id,

            first_name: data.first_name,
            last_name: data.last_name,

            college_id: Number(data.college_id),

            department_id: academicDetails.department_id,
            program_id: academicDetails.program_id,

            academic_session_id:
                academicDetails.academic_session_id,

            regulation_id: academicDetails.regulation_id,

            roll_number: data.roll_number,
            registration_number: data.registration_number,

            date_of_birth: data.date_of_birth,
            gender: data.gender,
            phone: data.phone,

            admission_date: data.admission_date,

            current_year: academicDetails.current_year,
            current_semester: academicDetails.current_semester,

            is_active: true,
            status: "ACTIVE",

            // Added family information fields
            father_name: data.father_name,
            mother_name: data.mother_name,
            guardian_phone: data.guardian_phone,
            emergency_contact: data.emergency_contact,
            address: data.address,
        },
        { transaction }
    );

    // Automatically create academic enrollment.
    // Required for examination marks and promotion.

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
            NULL,
            'ENROLLED',
            'PENDING',
            CURRENT_DATE(),
            :adminId,
            'Created by student registration',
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
                adminId,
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

        college_id: Number(data.college_id),
        department_id: academicDetails.department_id,
        program_id: academicDetails.program_id,

        academic_session_id:
            academicDetails.academic_session_id,

        regulation_id: academicDetails.regulation_id,
        semester_id: academicDetails.semester_id,

        current_year: academicDetails.current_year,
        current_semester: academicDetails.current_semester,

        enrollment_status: "ENROLLED",
    };
};

// ========================================================
// GET REGISTRATION OPTIONS
// GET /api/students/registration-options
// ========================================================

const getRegistrationOptions = async (req, res) => {
    try {
        const admin = await getAuthenticatedCollegeAdmin(req);

        const collegeId = Number(admin.college_id);

        if (
            clean(req.query.college_id) &&
            Number(req.query.college_id) !== collegeId
        ) {
            throw makeError(
                "Access to another college is not allowed",
                403
            );
        }

        const [
            departments,
            programs,
            academicSessions,
            regulations,
            programRegulations,
            semesters,
        ] = await Promise.all([

            Department.findAll({
                where: {
                    college_id: collegeId,
                    is_active: true,
                },
                attributes: [
                    "id",
                    "name",
                    "department_code",
                ],
                order: [["name", "ASC"]],
            }),

            DegreeProgram.findAll({
                where: {
                    college_id: collegeId,
                    is_active: true,
                },
                attributes: [
                    "id",
                    "department_id",
                    "program_name",
                    "program_code",
                    "degree_type",
                    "duration_years",
                    "total_semesters",
                ],
                order: [["program_name", "ASC"]],
            }),

            AcademicSession.findAll({
                where: {
                    college_id: collegeId,
                    is_active: true,
                },
                attributes: [
                    "id",
                    "session_name",
                    "start_date",
                    "end_date",
                    "is_current",
                ],
                order: [["start_date", "DESC"]],
            }),

            select(
                `SELECT
                    id,
                    regulation_code,
                    regulation_name
                 FROM academic_regulations
                 WHERE college_id = :collegeId
                   AND is_active = 1
                 ORDER BY regulation_name`,
                { collegeId }
            ),

            select(
                `SELECT
                    pr.id,
                    pr.program_id,
                    pr.regulation_id,
                    pr.academic_session_id
                 FROM program_regulations pr
                 INNER JOIN degree_programs p
                    ON p.id = pr.program_id
                 INNER JOIN academic_regulations r
                    ON r.id = pr.regulation_id
                 INNER JOIN academic_sessions s
                    ON s.id = pr.academic_session_id
                 WHERE pr.is_active = 1
                   AND p.college_id = :collegeId
                   AND r.college_id = :collegeId
                   AND s.college_id = :collegeId
                   AND p.is_active = 1
                   AND r.is_active = 1
                   AND s.is_active = 1`,
                { collegeId }
            ),

            select(
                `SELECT
                    sem.id,
                    sem.program_id,
                    sem.year_number,
                    sem.semester_number,
                    sem.semester_name
                 FROM semesters sem
                 INNER JOIN degree_programs p
                    ON p.id = sem.program_id
                 WHERE p.college_id = :collegeId
                   AND p.is_active = 1
                   AND sem.is_active = 1
                 ORDER BY
                    sem.program_id,
                    sem.semester_number`,
                { collegeId }
            ),
        ]);

        return res.status(200).json({
            success: true,
            data: {
                departments,
                programs,
                academic_sessions: academicSessions,
                regulations,
                program_regulations: programRegulations,
                semesters,
            },
        });
    } catch (error) {
        console.error("Registration Options Error:", error);

        return res
            .status(error.statusCode || 500)
            .json({
                success: false,
                message: error.statusCode
                    ? error.message
                    : "Unable to fetch registration options",
            });
    }
};

// ========================================================
// REGISTER INDIVIDUAL STUDENT
// POST /api/students/register
// ========================================================

const registerStudent = async (req, res) => {
    let transaction;

    try {
        const admin = await getAuthenticatedCollegeAdmin(req);

        const data = normalizeStudentData(
            req.body,
            admin.college_id
        );

        const errors = validateStudentData(data);

        if (errors.length) {
            return res.status(400).json({
                success: false,
                message: "Validation failed",
                errors,
            });
        }

        transaction = await db.transaction();

        const academicDetails =
            await validateAcademicDetails(data, transaction);

        await checkDuplicates(data, transaction);

        const student = await createStudent(
            data,
            academicDetails,
            admin.id,
            transaction
        );

        await transaction.commit();
        transaction = null;

        return res.status(201).json({
            success: true,
            message: "Student registered and enrolled successfully",
            data: student,
        });
    } catch (error) {
        if (transaction && !transaction.finished) {
            await transaction.rollback();
        }

        console.error("Student Registration Error:", error);

        const duplicate =
            error.name === "SequelizeUniqueConstraintError";

        return res
            .status(error.statusCode || (duplicate ? 409 : 500))
            .json({
                success: false,
                message: duplicate
                    ? "Student account or registration already exists"
                    : error.statusCode
                    ? error.message
                    : "Student registration failed",
            });
    }
};

// ========================================================
// ID-BASED BULK STUDENT REGISTRATION
// POST /api/students/bulk-register
// ========================================================

const bulkRegisterStudents = async (req, res) => {
    try {
        const admin = await getAuthenticatedCollegeAdmin(req);

        if (!req.file) {
            throw makeError(
                "Please upload an Excel or CSV file"
            );
        }

        const workbook = XLSX.read(req.file.buffer, {
            type: "buffer",
            cellDates: true,
        });

        const sheetName = workbook.SheetNames[0];

        if (!sheetName) {
            throw makeError(
                "The uploaded file contains no worksheet"
            );
        }

        const worksheet = workbook.Sheets[sheetName];

        const rows = XLSX.utils.sheet_to_json(worksheet, {
            defval: "",
            raw: true,
        });

        if (!rows.length) {
            throw makeError(
                "The uploaded file contains no student records"
            );
        }

        if (rows.length > 500) {
            throw makeError(
                "Maximum 500 students can be uploaded at once"
            );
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

            let transaction;

            try {
                const data = normalizeStudentData(
                    row,
                    admin.college_id
                );

                const errors = validateStudentData(data);

                if (errors.length) {
                    throw makeError(errors.join(", "));
                }

                const emailKey = data.email.toLowerCase();

                const rollKey =
                    data.roll_number.toLowerCase();

                const registrationKey =
                    data.registration_number.toLowerCase();

                if (
                    seenEmails.has(emailKey) ||
                    seenRollNumbers.has(rollKey) ||
                    seenRegistrationNumbers.has(registrationKey)
                ) {
                    throw makeError(
                        "Duplicate student identifiers in uploaded file"
                    );
                }

                transaction = await db.transaction();

                const academicDetails =
                    await validateAcademicDetails(
                        data,
                        transaction
                    );

                await checkDuplicates(data, transaction);

                const student = await createStudent(
                    data,
                    academicDetails,
                    admin.id,
                    transaction
                );

                await transaction.commit();
                transaction = null;

                seenEmails.add(emailKey);
                seenRollNumbers.add(rollKey);
                seenRegistrationNumbers.add(registrationKey);

                results.successful_records++;

                results.successful.push({
                    row: rowNumber,
                    ...student,
                });

            } catch (error) {
                if (transaction && !transaction.finished) {
                    await transaction.rollback();
                }

                results.failed_records++;

                results.failed.push({
                    row: rowNumber,
                    email: clean(row.email),
                    roll_number: clean(row.roll_number),
                    registration_number:
                        clean(row.registration_number),

                    reason:
                        error.name === "SequelizeUniqueConstraintError"
                            ? "Student account or registration already exists"
                            : error.statusCode
                            ? error.message
                            : "Unable to register student",
                });
            }
        }

        return res.status(200).json({
            success: true,
            message:
                results.failed_records === 0
                    ? "All students registered and enrolled successfully"
                    : "Bulk registration completed with some failed records",
            data: results,
        });

    } catch (error) {
        console.error("Bulk Registration Error:", error);

        return res
            .status(error.statusCode || 500)
            .json({
                success: false,
                message: error.statusCode
                    ? error.message
                    : "Unable to process uploaded file",
            });
    }
};

// ========================================================
// EXPORT CONTROLLERS
// ========================================================

module.exports = {
    getRegistrationOptions,
    registerStudent,
    bulkRegisterStudents,
};