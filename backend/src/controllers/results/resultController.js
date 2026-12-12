const XLSX = require("xlsx");
const { Op } = require("sequelize");

const sequelize = require("../../config/database");

const {
    AcademicSession,
    Department,
    DegreeProgram,
    Semester,
    Subject,
    Student,
    ResultUploadBatch,
    StudentResult,
    SubjectResult,
} = require("../../models");

// Your current college ID.
// Later, get this from the authenticated admin's college_id.
const COLLEGE_ID = 1;

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const sendError = (res, status, message) => {
    return res.status(status).json({
        success: false,
        message,
    });
};

const getUploadedById = (req) => {
    // Adapt these properties to the actual shape of req.user
    // set by your JWT authentication middleware.
    return (
        req.user?.id ||
        req.user?.userId ||
        req.user?.sub ||
        null
    );
};

const normalizeAssessmentType = (value) => {
    return String(value || "").trim().toUpperCase();
};

const getAssessmentField = (assessmentType) => {
    if (assessmentType === "INTERNAL") {
        return "internal_marks";
    }

    if (assessmentType === "EXTERNAL") {
        return "external_marks";
    }

    return null;
};

const parseMark = (value) => {
    if (value === undefined || value === null || value === "") {
        return null;
    }

    const mark = Number(value);

    if (!Number.isFinite(mark) || mark < 0) {
        return NaN;
    }

    return mark;
};

// --------------------------------------------------
// 1. GET MASTER DATA
// GET /api/results/master-data
// --------------------------------------------------

exports.getResultMasterData = async (req, res) => {
    try {
        const [
            academicSessions,
            departments,
            programs,
        ] = await Promise.all([
            AcademicSession.findAll({
                where: {
                    college_id: COLLEGE_ID,
                    is_active: true,
                },
                attributes: [
                    "id",
                    "session_name",
                    "start_date",
                    "end_date",
                    "is_current",
                ],
                order: [["id", "DESC"]],
            }),

            Department.findAll({
                where: {
                    college_id: COLLEGE_ID,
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
                    college_id: COLLEGE_ID,
                    is_active: true,
                },
                attributes: [
                    "id",
                    "department_id",
                    "program_name",
                    "program_code",
                    "degree_type",
                    "total_semesters",
                ],
                order: [["program_name", "ASC"]],
            }),
        ]);

        return res.status(200).json({
            success: true,
            data: {
                academic_sessions: academicSessions,
                departments,
                programs,
            },
        });
    } catch (error) {
        console.error("getResultMasterData:", error);

        return sendError(
            res,
            500,
            "Failed to fetch result master data"
        );
    }
};

// --------------------------------------------------
// 2. GET SEMESTERS
// GET /api/results/semesters?program_id=1
// --------------------------------------------------

exports.getResultSemesters = async (req, res) => {
    try {
        const { program_id } = req.query;

        if (!program_id) {
            return sendError(
                res,
                400,
                "program_id is required"
            );
        }

        const program = await DegreeProgram.findOne({
            where: {
                id: program_id,
                college_id: COLLEGE_ID,
                is_active: true,
            },
        });

        if (!program) {
            return sendError(
                res,
                404,
                "Degree program not found"
            );
        }

        const semesters = await Semester.findAll({
            where: {
                program_id,
                is_active: true,
            },
            attributes: [
                "id",
                "program_id",
                "year_number",
                "semester_number",
                "semester_name",
            ],
            order: [
                ["year_number", "ASC"],
                ["semester_number", "ASC"],
            ],
        });

        return res.status(200).json({
            success: true,
            data: semesters,
        });
    } catch (error) {
        console.error("getResultSemesters:", error);

        return sendError(
            res,
            500,
            "Failed to fetch semesters"
        );
    }
};

// --------------------------------------------------
// 3. GET SUBJECTS
// GET /api/results/subjects?program_id=1&semester_id=1
// --------------------------------------------------

exports.getResultSubjects = async (req, res) => {
    try {
        const { program_id, semester_id } = req.query;

        if (!program_id || !semester_id) {
            return sendError(
                res,
                400,
                "program_id and semester_id are required"
            );
        }

        const semester = await Semester.findOne({
            where: {
                id: semester_id,
                program_id,
                is_active: true,
            },
        });

        if (!semester) {
            return sendError(
                res,
                404,
                "Semester not found for this program"
            );
        }

        const subjects = await Subject.findAll({
            where: {
                semester_id,
                is_active: true,
            },
            attributes: [
                "id",
                "semester_id",
                "subject_code",
                "subject_name",
                "subject_type",
                "credits",
                "max_marks",
                "min_pass_marks",
            ],
            order: [["subject_code", "ASC"]],
        });

        return res.status(200).json({
            success: true,
            data: subjects,
        });
    } catch (error) {
        console.error("getResultSubjects:", error);

        return sendError(
            res,
            500,
            "Failed to fetch subjects"
        );
    }
};

// --------------------------------------------------
// 4. GET STUDENTS
// GET /api/results/students?academic_session_id=1
//     &department_id=1&program_id=1&semester_id=1
// --------------------------------------------------

exports.getResultStudents = async (req, res) => {
    try {
        const {
            academic_session_id,
            department_id,
            program_id,
            semester_id,
        } = req.query;

        if (
            !academic_session_id ||
            !department_id ||
            !program_id ||
            !semester_id
        ) {
            return sendError(
                res,
                400,
                "Academic session, department, program and semester are required"
            );
        }

        const program = await DegreeProgram.findOne({
            where: {
                id: program_id,
                college_id: COLLEGE_ID,
                department_id,
                is_active: true,
            },
        });

        if (!program) {
            return sendError(
                res,
                404,
                "Invalid department or degree program"
            );
        }

        const semester = await Semester.findOne({
            where: {
                id: semester_id,
                program_id,
                is_active: true,
            },
        });

        if (!semester) {
            return sendError(
                res,
                404,
                "Invalid semester for selected program"
            );
        }

        const students = await Student.findAll({
            where: {
                college_id: COLLEGE_ID,
                department_id,
                program_id,
                academic_session_id,
                is_active: true,
            },
            attributes: [
                "id",
                "user_id",
                "first_name",
                "last_name",
                "roll_number",
                "registration_number",
                "phone",
                "current_year",
                "current_semester",
            ],
            order: [["roll_number", "ASC"]],
        });

        return res.status(200).json({
            success: true,
            count: students.length,
            data: students,
        });
    } catch (error) {
        console.error("getResultStudents:", error);

        return sendError(
            res,
            500,
            "Failed to fetch students"
        );
    }
};

// --------------------------------------------------
// 5. DOWNLOAD EXCEL TEMPLATE
// GET /api/results/template
// --------------------------------------------------

exports.downloadResultTemplate = async (req, res) => {
    try {
        const {
            academic_session_id,
            department_id,
            program_id,
            semester_id,
            assessment_type,
        } = req.query;

        const type = normalizeAssessmentType(assessment_type);

        if (!["INTERNAL", "EXTERNAL"].includes(type)) {
            return sendError(
                res,
                400,
                "assessment_type must be INTERNAL or EXTERNAL"
            );
        }

        if (
            !academic_session_id ||
            !department_id ||
            !program_id ||
            !semester_id
        ) {
            return sendError(
                res,
                400,
                "Academic session, department, program and semester are required"
            );
        }

        const program = await DegreeProgram.findOne({
            where: {
                id: program_id,
                college_id: COLLEGE_ID,
                department_id,
                is_active: true,
            },
        });

        if (!program) {
            return sendError(
                res,
                404,
                "Invalid degree program"
            );
        }

        const semester = await Semester.findOne({
            where: {
                id: semester_id,
                program_id,
                is_active: true,
            },
        });

        if (!semester) {
            return sendError(
                res,
                404,
                "Invalid semester"
            );
        }

        const students = await Student.findAll({
            where: {
                college_id: COLLEGE_ID,
                department_id,
                program_id,
                academic_session_id,
                is_active: true,
            },
            attributes: [
                "roll_number",
                "registration_number",
                "first_name",
                "last_name",
            ],
            order: [["roll_number", "ASC"]],
        });

        const subjects = await Subject.findAll({
            where: {
                semester_id,
                is_active: true,
            },
            attributes: [
                "subject_code",
                "subject_name",
                "max_marks",
            ],
            order: [["subject_code", "ASC"]],
        });

        if (!subjects.length) {
            return sendError(
                res,
                404,
                "No active subjects found for this semester"
            );
        }

        const headers = [
            "roll_number",
            "registration_number",
            "student_name",
            ...subjects.map((subject) => subject.subject_code),
        ];

        const rows = students.map((student) => ({
            roll_number: student.roll_number,
            registration_number: student.registration_number,
            student_name: `${student.first_name || ""} ${student.last_name || ""}`.trim(),
            ...Object.fromEntries(
                subjects.map((subject) => [
                    subject.subject_code,
                    "",
                ])
            ),
        }));

        const worksheet = XLSX.utils.json_to_sheet(rows, {
            header: headers,
        });

        // Keep student identity columns readable.
        worksheet["!cols"] = [
            { wch: 18 },
            { wch: 22 },
            { wch: 30 },
            ...subjects.map(() => ({ wch: 15 })),
        ];

        const workbook = XLSX.utils.book_new();

        XLSX.utils.book_append_sheet(
            workbook,
            worksheet,
            "Student Marks"
        );

        const fileBuffer = XLSX.write(workbook, {
            type: "buffer",
            bookType: "xlsx",
        });

        const fileName =
            `${type}_Results_Semester_${semester.semester_number}.xlsx`;

        res.setHeader(
            "Content-Disposition",
            `attachment; filename="${fileName}"`
        );

        res.setHeader(
            "Content-Type",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        );

        return res.send(fileBuffer);
    } catch (error) {
        console.error("downloadResultTemplate:", error);

        return sendError(
            res,
            500,
            "Failed to generate Excel template"
        );
    }
};
// --------------------------------------------------
// 6. UPLOAD EXCEL MARKS
// POST /api/results/upload
// --------------------------------------------------

exports.uploadResultExcel = async (req, res) => {
    const transaction = await sequelize.transaction();

    try {
        const {
            academic_session_id,
            department_id,
            program_id,
            semester_id,
            assessment_type,
            examination_name,
        } = req.body;

        const type = normalizeAssessmentType(assessment_type);
        const marksField = getAssessmentField(type);

        if (!marksField) {
            await transaction.rollback();

            return sendError(
                res,
                400,
                "assessment_type must be INTERNAL or EXTERNAL"
            );
        }

        if (!req.file) {
            await transaction.rollback();

            return sendError(
                res,
                400,
                "Please upload an Excel file"
            );
        }

        if (
            !academic_session_id ||
            !department_id ||
            !program_id ||
            !semester_id
        ) {
            await transaction.rollback();

            return sendError(
                res,
                400,
                "Academic session, department, program and semester are required"
            );
        }

        const uploadedById = getUploadedById(req);

        if (!uploadedById) {
            await transaction.rollback();

            return sendError(
                res,
                401,
                "Authenticated user ID was not found"
            );
        }

        const examName = String(
            examination_name || "Regular"
        ).trim();

        if (!examName) {
            await transaction.rollback();

            return sendError(
                res,
                400,
                "examination_name cannot be empty"
            );
        }

        // Validate program and department.
        const program = await DegreeProgram.findOne({
            where: {
                id: program_id,
                college_id: COLLEGE_ID,
                department_id,
                is_active: true,
            },
            transaction,
        });

        if (!program) {
            await transaction.rollback();

            return sendError(
                res,
                404,
                "Invalid department or degree program"
            );
        }

        // Validate semester.
        const semester = await Semester.findOne({
            where: {
                id: semester_id,
                program_id,
                is_active: true,
            },
            transaction,
        });

        if (!semester) {
            await transaction.rollback();

            return sendError(
                res,
                404,
                "Invalid semester for selected program"
            );
        }

        // Validate academic session.
        const academicSession = await AcademicSession.findOne({
            where: {
                id: academic_session_id,
                college_id: COLLEGE_ID,
                is_active: true,
            },
            transaction,
        });

        if (!academicSession) {
            await transaction.rollback();

            return sendError(
                res,
                404,
                "Academic session not found"
            );
        }

        // Get students belonging to the selected filters.
        const students = await Student.findAll({
            where: {
                college_id: COLLEGE_ID,
                department_id,
                program_id,
                academic_session_id,
                is_active: true,
            },
            transaction,
        });

        const studentByRollNumber = new Map();

        for (const student of students) {
            if (student.roll_number) {
                studentByRollNumber.set(
                    String(student.roll_number).trim().toUpperCase(),
                    student
                );
            }
        }

        // Get subjects belonging to the selected semester.
        const subjects = await Subject.findAll({
            where: {
                semester_id,
                is_active: true,
            },
            transaction,
        });

        const subjectByCode = new Map();

        for (const subject of subjects) {
            subjectByCode.set(
                String(subject.subject_code).trim().toUpperCase(),
                subject
            );
        }

        if (!subjects.length) {
            await transaction.rollback();

            return sendError(
                res,
                400,
                "No active subjects found for this semester"
            );
        }

        // Read Excel.
        const workbook = XLSX.read(req.file.buffer, {
            type: "buffer",
            cellDates: true,
        });

        const sheetName = workbook.SheetNames[0];

        if (!sheetName) {
            await transaction.rollback();

            return sendError(
                res,
                400,
                "Excel file does not contain a worksheet"
            );
        }

        const worksheet = workbook.Sheets[sheetName];

        const excelRows = XLSX.utils.sheet_to_json(
            worksheet,
            {
                defval: "",
                raw: false,
            }
        );

        if (!excelRows.length) {
            await transaction.rollback();

            return sendError(
                res,
                400,
                "Excel file contains no student records"
            );
        }

        // Normalize Excel headers.
        const normalizedRows = excelRows.map((row) => {
            const normalized = {};

            Object.entries(row).forEach(([key, value]) => {
                normalized[String(key).trim().toUpperCase()] = value;
            });

            return normalized;
        });

        // Validate required identity column.
        const firstRow = normalizedRows[0];

        if (!Object.prototype.hasOwnProperty.call(
            firstRow,
            "ROLL_NUMBER"
        )) {
            await transaction.rollback();

            return sendError(
                res,
                400,
                "Excel must contain a roll_number column"
            );
        }

        // Validate that all selected subject columns exist.
        const uploadedSubjectColumns = Object.keys(firstRow);

        const missingSubjects = subjects.filter((subject) => {
            const code = String(subject.subject_code)
                .trim()
                .toUpperCase();

            return !uploadedSubjectColumns.includes(code);
        });

        if (missingSubjects.length) {
            await transaction.rollback();

            return res.status(400).json({
                success: false,
                message: "Excel is missing subject columns",
                missing_subjects: missingSubjects.map(
                    (subject) => subject.subject_code
                ),
            });
        }

        // Reject unexpected subject columns.
        const identityColumns = [
            "ROLL_NUMBER",
            "REGISTRATION_NUMBER",
            "STUDENT_NAME",
        ];

        const unexpectedColumns = uploadedSubjectColumns.filter(
            (column) =>
                !identityColumns.includes(column) &&
                !subjectByCode.has(column)
        );

        if (unexpectedColumns.length) {
            await transaction.rollback();

            return res.status(400).json({
                success: false,
                message: "Excel contains unknown columns",
                unknown_columns: unexpectedColumns,
            });
        }

        // Validate every row before saving.
        const preparedRows = [];
        const errors = [];
        const seenRollNumbers = new Set();

        for (let index = 0; index < normalizedRows.length; index++) {
            const row = normalizedRows[index];
            const excelRowNumber = index + 2;

            const rollNumber = String(
                row.ROLL_NUMBER || ""
            ).trim().toUpperCase();

            if (!rollNumber) {
                errors.push({
                    row: excelRowNumber,
                    message: "Roll number is missing",
                });

                continue;
            }

            if (seenRollNumbers.has(rollNumber)) {
                errors.push({
                    row: excelRowNumber,
                    roll_number: rollNumber,
                    message: "Duplicate roll number in Excel",
                });

                continue;
            }

            seenRollNumbers.add(rollNumber);

            const student = studentByRollNumber.get(rollNumber);

            if (!student) {
                errors.push({
                    row: excelRowNumber,
                    roll_number: rollNumber,
                    message: "Student not found for selected filters",
                });

                continue;
            }

            const marks = [];

            for (const subject of subjects) {
                const subjectCode = String(subject.subject_code)
                    .trim()
                    .toUpperCase();

                const rawMark = row[subjectCode];

                // Blank mark cells mean no update for that subject.
                if (
                    rawMark === "" ||
                    rawMark === null ||
                    rawMark === undefined
                ) {
                    continue;
                }

                const mark = parseMark(rawMark);

                if (Number.isNaN(mark)) {
                    errors.push({
                        row: excelRowNumber,
                        roll_number: rollNumber,
                        subject_code: subjectCode,
                        message: "Marks must be a non-negative number",
                    });

                    continue;
                }

                // max_marks is the overall subject maximum in your
                // current model. It is only used as a broad ceiling.
                if (
                    subject.max_marks !== null &&
                    subject.max_marks !== undefined &&
                    mark > Number(subject.max_marks)
                ) {
                    errors.push({
                        row: excelRowNumber,
                        roll_number: rollNumber,
                        subject_code: subjectCode,
                        message: `Marks cannot exceed subject maximum (${subject.max_marks})`,
                    });

                    continue;
                }

                marks.push({
                    subject,
                    mark,
                });
            }

            preparedRows.push({
                student,
                marks,
            });
        }

        if (errors.length) {
            await transaction.rollback();

            return res.status(400).json({
                success: false,
                message: "Excel validation failed. No marks were saved.",
                total_errors: errors.length,
                errors,
            });
        }

        const totalRecords = preparedRows.length;

        // Create upload batch.
        const batch = await ResultUploadBatch.create(
            {
                college_id: COLLEGE_ID,
                program_id,
                semester_id,
                academic_session_id,
                uploaded_by_id: uploadedById,
                assessment_type: type,
                file_name: req.file.originalname,
                file_url: null,
                total_records: totalRecords,
                successful_records: 0,
                failed_records: 0,
            },
            { transaction }
        );

        let successfulRecords = 0;
        let updatedSubjectCount = 0;

        for (const item of preparedRows) {
            const { student, marks } = item;

            // Find the parent result for this student, semester,
            // academic session and examination.
            let studentResult = await StudentResult.findOne({
                where: {
                    student_id: student.id,
                    semester_id,
                    academic_session_id,
                    examination_name: examName,
                },
                transaction,
            });

            if (!studentResult) {
                studentResult = await StudentResult.create(
                    {
                        student_id: student.id,
                        semester_id,
                        academic_session_id,
                        upload_batch_id: batch.id,
                        examination_name: examName,
                        total_marks_obtained: 0,
                        maximum_marks: 0,
                        percentage: 0,
                    },
                    { transaction }
                );
            } else {
                // This field points to the latest upload batch.
                await studentResult.update(
                    {
                        upload_batch_id: batch.id,
                    },
                    { transaction }
                );
            }

            for (const { subject, mark } of marks) {
                let subjectResult = await SubjectResult.findOne({
                    where: {
                        student_result_id: studentResult.id,
                        subject_id: subject.id,
                    },
                    transaction,
                });

                if (!subjectResult) {
                    // New result: initialize all mark columns.
                    subjectResult = await SubjectResult.create(
                        {
                            student_result_id: studentResult.id,
                            subject_id: subject.id,
                            internal_marks:
                                type === "INTERNAL" ? mark : 0,
                            external_marks:
                                type === "EXTERNAL" ? mark : 0,
                            practical_marks: 0,
                            total_marks: 0,
                            maximum_marks: Number(subject.max_marks || 0),
                        },
                        { transaction }
                    );
                } else {
                    // Important: update ONLY the selected assessment.
                    // The other marks remain unchanged.
                    await subjectResult.update(
                        {
                            [marksField]: mark,
                        },
                        { transaction }
                    );
                }

                updatedSubjectCount++;
            }

            successfulRecords++;
        }

        await batch.update(
            {
                successful_records: successfulRecords,
            },
            { transaction }
        );

        await transaction.commit();

        return res.status(200).json({
            success: true,
            message: `${type} marks uploaded successfully`,
            data: {
                batch_id: batch.id,
                assessment_type: type,
                total_records: totalRecords,
                successful_records: successfulRecords,
                updated_subject_results: updatedSubjectCount,
            },
        });
    } catch (error) {
        if (!transaction.finished) {
            await transaction.rollback();
        }

        console.error("uploadResultExcel:", error);

        return sendError(
            res,
            500,
            "Failed to upload result Excel file"
        );
    }
};

// --------------------------------------------------
// 7. GET UPLOAD HISTORY
// GET /api/results/uploads
// --------------------------------------------------

exports.getResultUploadHistory = async (req, res) => {
    try {
        const {
            academic_session_id,
            department_id,
            program_id,
            semester_id,
            assessment_type,
            page = 1,
            limit = 10,
        } = req.query;

        const pageNumber = Math.max(Number(page) || 1, 1);
        const limitNumber = Math.min(
            Math.max(Number(limit) || 10, 1),
            100
        );

        const where = {
            college_id: COLLEGE_ID,
        };

        if (academic_session_id) {
            where.academic_session_id = academic_session_id;
        }

        if (program_id) {
            where.program_id = program_id;
        }

        if (semester_id) {
            where.semester_id = semester_id;
        }

        if (assessment_type) {
            const type = normalizeAssessmentType(assessment_type);

            if (!["INTERNAL", "EXTERNAL"].includes(type)) {
                return sendError(
                    res,
                    400,
                    "Invalid assessment_type"
                );
            }

            where.assessment_type = type;
        }

        const result = await ResultUploadBatch.findAndCountAll({
            where,
            include: [
                {
                    model: DegreeProgram,
                    as: "program",
                    attributes: [
                        "id",
                        "program_name",
                        "program_code",
                    ],
                    ...(department_id
                        ? {
                            where: {
                                department_id,
                            },
                        }
                        : {}),
                },
                {
                    model: Semester,
                    as: "semester",
                    attributes: [
                        "id",
                        "semester_name",
                        "year_number",
                        "semester_number",
                    ],
                },
                {
                    model: AcademicSession,
                    as: "academic_session",
                    attributes: [
                        "id",
                        "session_name",
                    ],
                },
                {
                    model: require("../../models/User"),
                    as: "uploaded_by",
                    attributes: [
                        "id",
                        "name",
                        "email",
                    ],
                },
            ],
            order: [["created_at", "DESC"]],
            limit: limitNumber,
            offset: (pageNumber - 1) * limitNumber,
            distinct: true,
        });

        return res.status(200).json({
            success: true,
            count: result.count,
            page: pageNumber,
            limit: limitNumber,
            total_pages: Math.ceil(
                result.count / limitNumber
            ),
            data: result.rows,
        });
    } catch (error) {
        console.error("getResultUploadHistory:", error);

        return sendError(
            res,
            500,
            "Failed to fetch upload history"
        );
    }
};