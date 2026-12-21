
const {
    Department,
    DegreeProgram,
    AcademicSession,
    Semester,
    Subject,
} = require("../../models/students");
const { QueryTypes } = require("sequelize");
const { Op } = require("sequelize");

const COLLEGE_ID = 1;

// Common error response
const handleError = (res, error) => {
    console.error(error);

    if (error.name === "SequelizeUniqueConstraintError") {
        return res.status(409).json({
            success: false,
            message: "This record already exists",
        });
    }

    return res.status(500).json({
        success: false,
        message: "Internal server error",
    });
};

// ========================================
// 1. DEPARTMENTS
// ========================================

exports.getDepartments = async (req, res) => {
    try {
        const departments = await Department.findAll({
            where: {
                college_id: COLLEGE_ID,
                ...(req.query.status === "all"
                    ? {}
                    : { is_active: true }),
            },
            order: [["name", "ASC"]],
        });

        return res.status(200).json({
            success: true,
            data: departments,
        });
    } catch (error) {
        return handleError(res, error);
    }
};

exports.createDepartment = async (req, res) => {
    try {
        const { name, department_code, description } = req.body;

        if (!name || !department_code) {
            return res.status(400).json({
                success: false,
                message: "Department name and code are required",
            });
        }

        const department = await Department.create({
            college_id: COLLEGE_ID,
            name: name.trim(),
            department_code: department_code.trim(),
            description,
        });

        return res.status(201).json({
            success: true,
            message: "Department created successfully",
            data: department,
        });
    } catch (error) {
        return handleError(res, error);
    }
};

exports.updateDepartment = async (req, res) => {
    try {
        const { name, department_code, description } = req.body;

        const department = await Department.findOne({
            where: {
                id: req.params.id,
                college_id: COLLEGE_ID,
            },
        });

        if (!department) {
            return res.status(404).json({
                success: false,
                message: "Department not found",
            });
        }

        await department.update({
            ...(name !== undefined && { name: name.trim() }),
            ...(department_code !== undefined && {
                department_code: department_code.trim(),
            }),
            ...(description !== undefined && { description }),
        });

        return res.json({
            success: true,
            message: "Department updated successfully",
            data: department,
        });
    } catch (error) {
        return handleError(res, error);
    }
};

exports.updateDepartmentStatus = async (req, res) => {
    try {
        const { is_active } = req.body;

        if (typeof is_active !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "is_active must be true or false",
            });
        }

        const department = await Department.findOne({
            where: {
                id: req.params.id,
                college_id: COLLEGE_ID,
            },
        });

        if (!department) {
            return res.status(404).json({
                success: false,
                message: "Department not found",
            });
        }

        await department.update({ is_active });

        return res.json({
            success: true,
            message: "Department status updated",
            data: department,
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// ========================================
// 2. DEGREE PROGRAMS
// ========================================

exports.getPrograms = async (req, res) => {
    try {
        const where = {
            college_id: COLLEGE_ID,
        };

        if (req.query.department_id) {
            where.department_id = req.query.department_id;
        }

        if (req.query.status !== "all") {
            where.is_active = true;
        }

        const programs = await DegreeProgram.findAll({
            where,
            include: [{
                model: Department,
                as: "department",
                attributes: ["id", "name", "department_code"],
            }],
            order: [["program_name", "ASC"]],
        });

        return res.json({
            success: true,
            data: programs,
        });
    } catch (error) {
        return handleError(res, error);
    }
};

exports.createProgram = async (req, res) => {
    try {
        const {
            department_id,
            program_name,
            program_code,
            degree_type,
            duration_years,
            semesters_per_year,
            total_semesters,
            description,
        } = req.body;

        if (
            !department_id ||
            !program_name ||
            !program_code ||
            !degree_type
        ) {
            return res.status(400).json({
                success: false,
                message: "Department, program name, code and degree type are required",
            });
        }

        const department = await Department.findOne({
            where: {
                id: department_id,
                college_id: COLLEGE_ID,
                is_active: true,
            },
        });

        if (!department) {
            return res.status(400).json({
                success: false,
                message: "Invalid or inactive department",
            });
        }

        const program = await DegreeProgram.create({
            college_id: COLLEGE_ID,
            department_id,
            program_name: program_name.trim(),
            program_code: program_code.trim(),
            degree_type,
            duration_years: duration_years || 3,
            semesters_per_year: semesters_per_year || 2,
            total_semesters: total_semesters || 6,
            description,
        });

        return res.status(201).json({
            success: true,
            message: "Program created successfully",
            data: program,
        });
    } catch (error) {
        return handleError(res, error);
    }
};

exports.updateProgram = async (req, res) => {
    try {
        const program = await DegreeProgram.findOne({
            where: {
                id: req.params.id,
                college_id: COLLEGE_ID,
            },
        });

        if (!program) {
            return res.status(404).json({
                success: false,
                message: "Program not found",
            });
        }

        const allowedFields = [
            "department_id",
            "program_name",
            "program_code",
            "degree_type",
            "duration_years",
            "semesters_per_year",
            "total_semesters",
            "description",
        ];

        const updates = {};

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        if (updates.department_id) {
            const department = await Department.findOne({
                where: {
                    id: updates.department_id,
                    college_id: COLLEGE_ID,
                    is_active: true,
                },
            });

            if (!department) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid department",
                });
            }
        }

        await program.update(updates);

        return res.json({
            success: true,
            message: "Program updated successfully",
            data: program,
        });
    } catch (error) {
        return handleError(res, error);
    }
};

exports.updateProgramStatus = async (req, res) => {
    try {
        const { is_active } = req.body;

        if (typeof is_active !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "is_active must be true or false",
            });
        }

        const program = await DegreeProgram.findOne({
            where: {
                id: req.params.id,
                college_id: COLLEGE_ID,
            },
        });

        if (!program) {
            return res.status(404).json({
                success: false,
                message: "Program not found",
            });
        }

        await program.update({ is_active });

        return res.json({
            success: true,
            message: "Program status updated",
            data: program,
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// ========================================
// 3. ACADEMIC SESSIONS
// ========================================

exports.getAcademicSessions = async (req, res) => {
    try {
        const sessions = await AcademicSession.findAll({
            where: {
                college_id: COLLEGE_ID,
            },
            order: [["start_date", "DESC"]],
        });

        return res.json({
            success: true,
            data: sessions,
        });
    } catch (error) {
        return handleError(res, error);
    }
};

exports.createAcademicSession = async (req, res) => {
    try {
        const {
            session_name,
            start_date,
            end_date,
            is_current,
        } = req.body;

        if (!session_name || !start_date || !end_date) {
            return res.status(400).json({
                success: false,
                message: "Session name, start date and end date are required",
            });
        }

        if (new Date(end_date) <= new Date(start_date)) {
            return res.status(400).json({
                success: false,
                message: "End date must be after start date",
            });
        }

        const { default: sequelize } = {};

        const session = await AcademicSession.sequelize.transaction(
            async (transaction) => {
                if (is_current === true) {
                    await AcademicSession.update(
                        { is_current: false },
                        {
                            where: { college_id: COLLEGE_ID },
                            transaction,
                        }
                    );
                }

                return AcademicSession.create(
                    {
                        college_id: COLLEGE_ID,
                        session_name,
                        start_date,
                        end_date,
                        is_current: is_current === true,
                    },
                    { transaction }
                );
            }
        );

        return res.status(201).json({
            success: true,
            message: "Academic session created successfully",
            data: session,
        });
    } catch (error) {
        return handleError(res, error);
    }
};

exports.updateAcademicSession = async (req, res) => {
    try {
        const session = await AcademicSession.findOne({
            where: {
                id: req.params.id,
                college_id: COLLEGE_ID,
            },
        });

        if (!session) {
            return res.status(404).json({
                success: false,
                message: "Academic session not found",
            });
        }

        const {
            session_name,
            start_date,
            end_date,
            is_current,
            is_active,
        } = req.body;

        const newStart = start_date ?? session.start_date;
        const newEnd = end_date ?? session.end_date;

        if (new Date(newEnd) <= new Date(newStart)) {
            return res.status(400).json({
                success: false,
                message: "End date must be after start date",
            });
        }

        const updated = await AcademicSession.sequelize.transaction(
            async (transaction) => {
                if (is_current === true) {
                    await AcademicSession.update(
                        { is_current: false },
                        {
                            where: { college_id: COLLEGE_ID },
                            transaction,
                        }
                    );
                }

                await session.update(
                    {
                        ...(session_name !== undefined && { session_name }),
                        start_date: newStart,
                        end_date: newEnd,
                        ...(is_current !== undefined && { is_current }),
                        ...(is_active !== undefined && { is_active }),
                    },
                    { transaction }
                );

                return session;
            }
        );

        return res.json({
            success: true,
            message: "Academic session updated successfully",
            data: updated,
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// ========================================
// 4. SEMESTERS
// ========================================

exports.getSemesters = async (req, res) => {
    try {
        const where = {};

        if (req.query.program_id) {
            where.program_id = req.query.program_id;
        }

        if (req.query.status !== "all") {
            where.is_active = true;
        }

        const semesters = await Semester.findAll({
            where,
            include: [{
                model: DegreeProgram,
                as: "program",
                where: { college_id: COLLEGE_ID },
                attributes: ["id", "program_name", "program_code"],
            }],
            order: [
                ["program_id", "ASC"],
                ["semester_number", "ASC"],
            ],
        });

        return res.json({
            success: true,
            data: semesters,
        });
    } catch (error) {
        return handleError(res, error);
    }
};

exports.createSemester = async (req, res) => {
    try {
        const {
            program_id,
            year_number,
            semester_number,
            semester_name,
        } = req.body;

        if (
            !program_id ||
            !year_number ||
            !semester_number ||
            !semester_name
        ) {
            return res.status(400).json({
                success: false,
                message: "All semester fields are required",
            });
        }

        const program = await DegreeProgram.findOne({
            where: {
                id: program_id,
                college_id: COLLEGE_ID,
                is_active: true,
            },
        });

        if (!program) {
            return res.status(400).json({
                success: false,
                message: "Invalid program",
            });
        }

        if (
            year_number < 1 ||
            year_number > program.duration_years ||
            semester_number < 1 ||
            semester_number > program.total_semesters
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid year or semester number",
            });
        }

        const semester = await Semester.create({
            program_id,
            year_number,
            semester_number,
            semester_name,
        });

        return res.status(201).json({
            success: true,
            message: "Semester created successfully",
            data: semester,
        });
    } catch (error) {
        return handleError(res, error);
    }
};

exports.updateSemester = async (req, res) => {
    try {
        const semester = await Semester.findOne({
            where: { id: req.params.id },
            include: [{
                model: DegreeProgram,
                as: "program",
                where: { college_id: COLLEGE_ID },
            }],
        });

        if (!semester) {
            return res.status(404).json({
                success: false,
                message: "Semester not found",
            });
        }

        const {
            year_number,
            semester_number,
            semester_name,
            is_active,
        } = req.body;

        await semester.update({
            ...(year_number !== undefined && { year_number }),
            ...(semester_number !== undefined && { semester_number }),
            ...(semester_name !== undefined && { semester_name }),
            ...(is_active !== undefined && { is_active }),
        });

        return res.json({
            success: true,
            message: "Semester updated successfully,6565763456",
            data: semester,
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// ========================================
// 5. SUBJECTS
// ========================================

exports.getSubjects = async (req, res) => {
    try {
        const where = {};

        if (req.query.semester_id) {
            where.semester_id = req.query.semester_id;
        }

        if (req.query.status !== "all") {
            where.is_active = true;
        }

        const subjects = await Subject.findAll({
            where,
            include: [{
                model: Semester,
                as: "semester",
                include: [{
                    model: DegreeProgram,
                    as: "program",
                    where: { college_id: COLLEGE_ID },
                    attributes: ["id", "program_name"],
                }],
            }],
            order: [["subject_name", "ASC"]],
        });

        return res.json({
            success: true,
            data: subjects,
        });
    } catch (error) {
        return handleError(res, error);
    }
};

exports.createSubject = async (req, res) => {
    try {
        const {
            semester_id,
            subject_code,
            subject_name,
            subject_type,
            credits,
            max_marks,
            min_pass_marks,
        } = req.body;

        if (
            !semester_id ||
            !subject_code ||
            !subject_name ||
            max_marks === undefined ||
            min_pass_marks === undefined
        ) {
            return res.status(400).json({
                success: false,
                message: "Semester, subject code, name and marks are required",
            });
        }

        const semester = await Semester.findOne({
            where: { id: semester_id },
            include: [{
                model: DegreeProgram,
                as: "program",
                where: {
                    college_id: COLLEGE_ID,
                    is_active: true,
                },
            }],
        });

        if (!semester) {
            return res.status(400).json({
                success: false,
                message: "Invalid semester",
            });
        }

        if (
            !Number.isFinite(Number(max_marks)) ||
            !Number.isFinite(Number(min_pass_marks)) ||
            Number(max_marks) <= 0 ||
            Number(min_pass_marks) < 0 ||
            Number(min_pass_marks) > Number(max_marks)
        ) {
            return res.status(400).json({
                success: false,
                message: "Please enter valid maximum and pass marks",
            });
        }

        const subject = await Subject.create({
            semester_id,
            subject_code,
            subject_name,
            subject_type: subject_type || "THEORY",
            credits: credits || 0,
            max_marks,
            min_pass_marks,
        });

        return res.status(201).json({
            success: true,
            message: "Subject created successfully",
            data: subject,
        });
    } catch (error) {
        return handleError(res, error);
    }
};

exports.updateSubject = async (req, res) => {
    try {
        const subject = await Subject.findOne({
            where: { id: req.params.id },
            include: [{
                model: Semester,
                as: "semester",
                include: [{
                    model: DegreeProgram,
                    as: "program",
                    where: { college_id: COLLEGE_ID },
                }],
            }],
        });

        if (!subject) {
            return res.status(404).json({
                success: false,
                message: "Subject not found",
            });
        }

        const allowedFields = [
            "subject_code",
            "subject_name",
            "subject_type",
            "credits",
            "max_marks",
            "min_pass_marks",
            "is_active",
        ];

        const updates = {};

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        const maxMarks = Number(
            updates.max_marks ?? subject.max_marks
        );

        const passMarks = Number(
            updates.min_pass_marks ?? subject.min_pass_marks
        );

        if (
            !Number.isFinite(maxMarks) ||
            !Number.isFinite(passMarks) ||
            maxMarks <= 0 ||
            passMarks < 0 ||
            passMarks > maxMarks
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid maximum or pass marks",
            });
        }

        await subject.update(updates);

        return res.json({
            success: true,
            message: "Subject updated successfully",
            data: subject,
        });
    } catch (error) {
        return handleError(res, error);
    }




};
// DELETE SUBJECT (SOFT DELETE)
// DELETE SUBJECT BY ID (PERMANENT DELETE)
exports.deleteSubject = async (req, res) => {
    try {
        const { id } = req.params;

        const subject = await Subject.findByPk(id);

        if (!subject) {
            return res.status(404).json({
                success: false,
                message: "Subject not found",
            });
        }

        await Subject.destroy({
            where: {
                id,
            },
        });

        return res.status(200).json({
            success: true,
            message: "Subject deleted successfully",
        });

    } catch (error) {
        return handleError(res, error);
    }
};
exports.getMasterData = async (req, res) => {
    try {
        const [
            departments,
            programs,
            academicSessions,
        ] = await Promise.all([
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
                    "duration_years",
                    "total_semesters",
                ],
                order: [["program_name", "ASC"]],
            }),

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
                order: [["start_date", "DESC"]],
            }),
        ]);

        return res.status(200).json({
            success: true,
            message: "Master data fetched successfully",
            data: {
                departments,
                programs,
                academic_sessions: academicSessions,
            },
        });

    } catch (error) {
        console.error("Get Master Data Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch master data",
        });
    }
};


// ========================================
// 6. DYNAMIC SUBJECT TYPES
// ========================================

// GET ALL SUBJECT TYPES
exports.getSubjectTypes = async (req, res) => {
    try {
        const types = await Subject.sequelize.query(
            `SELECT
                id,
                college_id,
                type_name,
                is_active
             FROM subject_types
             WHERE college_id = :collegeId
               AND is_active = 1
             ORDER BY type_name ASC`,
            {
                replacements: {
                    collegeId: COLLEGE_ID,
                },
                type: QueryTypes.SELECT,
            }
        );

        return res.status(200).json({
            success: true,
            data: types,
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// CREATE NEW SUBJECT TYPE
exports.createSubjectType = async (req, res) => {
    try {
        const typeName = String(
            req.body?.type_name || ""
        ).trim().toUpperCase();

        if (!typeName || typeName.length > 50) {
            return res.status(400).json({
                success: false,
                message:
                    "Subject Type is required and must be 50 characters or fewer",
            });
        }

        const existing = await Subject.sequelize.query(
            `SELECT id
             FROM subject_types
             WHERE college_id = :collegeId
               AND type_name = :typeName
             LIMIT 1`,
            {
                replacements: {
                    collegeId: COLLEGE_ID,
                    typeName,
                },
                type: QueryTypes.SELECT,
            }
        );

        if (existing.length) {
            return res.status(409).json({
                success: false,
                message: "Subject Type already exists",
            });
        }

        await Subject.sequelize.query(
            `INSERT INTO subject_types
                (college_id, type_name, is_active)
             VALUES
                (:collegeId, :typeName, 1)`,
            {
                replacements: {
                    collegeId: COLLEGE_ID,
                    typeName,
                },
            }
        );

        return res.status(201).json({
            success: true,
            message: "Subject Type created successfully",
            data: {
                type_name: typeName,
            },
        });
    } catch (error) {
        return handleError(res, error);
    }
};