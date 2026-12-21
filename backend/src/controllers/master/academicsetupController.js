
const AcademicSetup = require("../../models/students/AcademicSetup");
const AcademicRegulation = require("../../models/students/AcademicRegulation");
const ProgramRegulation = require("../../models/students/ProgramRegulation");
const DegreeProgram = require("../../models/students/DegreeProgram");
const AcademicSession = require("../../models/students/AcademicSession");
// ========================================
// COMMON ERROR HANDLER
// ========================================

const handleError = (res, error) => {
    console.error("Academic Setup API Error:", error);

    if (error.name === "SequelizeUniqueConstraintError") {
        return res.status(409).json({
            success: false,
            message: "Exam type already exists",
        });
    }

    return res.status(500).json({
        success: false,
        message: "Internal server error",
    });
};

// ========================================
// GET EXAM TYPE BY ID
// ========================================

exports.getExamTypeById = async (req, res) => {
    try {
        const collegeId = Number(req.user?.college_id);
        const examTypeId = Number(req.params.id);

        if (!collegeId) {
            return res.status(403).json({
                success: false,
                message: "Admin college not assigned",
            });
        }

        if (!Number.isInteger(examTypeId) || examTypeId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid exam type ID",
            });
        }

        const examType = await AcademicSetup.findOne({
            where: {
                id: examTypeId,
                college_id: collegeId,
            },
        });

        if (!examType) {
            return res.status(404).json({
                success: false,
                message: "Exam type not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Exam type fetched successfully",
            data: examType,
        });

    } catch (error) {
        return handleError(res, error);
    }
};

// ========================================
// UPDATE EXAM TYPE
// ========================================

exports.updateExamType = async (req, res) => {
    try {
        const collegeId = Number(req.user?.college_id);
        const examTypeId = Number(req.params.id);

        if (!collegeId) {
            return res.status(403).json({
                success: false,
                message: "Admin college not assigned",
            });
        }

        if (!Number.isInteger(examTypeId) || examTypeId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid exam type ID",
            });
        }

        const examType = await AcademicSetup.findOne({
            where: {
                id: examTypeId,
                college_id: collegeId,
            },
        });

        if (!examType) {
            return res.status(404).json({
                success: false,
                message: "Exam type not found",
            });
        }

        const {
            exam_name,
            exam_code,
            display_order,
            is_active,
        } = req.body;

        const updates = {};

        // Exam name
        if (exam_name !== undefined) {
            const name = String(exam_name).trim();

            if (!name || name.length > 150) {
                return res.status(400).json({
                    success: false,
                    message: "Valid exam name is required",
                });
            }

            updates.exam_name = name;
        }

        // Exam code
        if (exam_code !== undefined) {
            const code = String(exam_code).trim();

            if (!code || code.length > 50) {
                return res.status(400).json({
                    success: false,
                    message: "Valid exam code is required",
                });
            }

            updates.exam_code = code;
        }

        // Display order
        if (display_order !== undefined) {
            const order = Number(display_order);

            if (!Number.isInteger(order) || order < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Display order must be a valid non-negative integer",
                });
            }

            updates.display_order = order;
        }

        // Active status
        if (is_active !== undefined) {
            if (
                ![true, false, 0, 1, "0", "1"].includes(is_active)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "is_active must be true or false",
                });
            }

            updates.is_active =
                is_active === true ||
                is_active === 1 ||
                is_active === "1";
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "At least one field is required to update",
            });
        }

        await examType.update(updates);

        return res.status(200).json({
            success: true,
            message: "Exam type updated successfully",
            data: examType,
        });

    } catch (error) {
        return handleError(res, error);
    }
};

exports.deleteExamType = async (req, res) => {
    try {
        const collegeId = Number(req.user?.college_id);
        const examTypeId = Number(req.params.id);

        if (!collegeId) {
            return res.status(403).json({
                success: false,
                message: "Admin college not assigned",
            });
        }

        if (!Number.isInteger(examTypeId) || examTypeId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid exam type ID",
            });
        }

        const examType = await AcademicSetup.findOne({
            where: {
                id: examTypeId,
                college_id: collegeId,
            },
        });

        if (!examType) {
            return res.status(404).json({
                success: false,
                message: "Exam type not found",
            });
        }

        await examType.destroy();

        return res.status(200).json({
            success: true,
            message: "Exam type deleted successfully",
        });

    } catch (error) {
        console.error("Delete Exam Type Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to delete exam type",
        });
    }
};


// ========================================
// GET ACADEMIC REGULATION BY ID
// ========================================

exports.getAcademicRegulationById = async (req, res) => {
    try {
        const collegeId = Number(req.user?.college_id);
        const regulationId = Number(req.params.id);

        if (!collegeId) {
            return res.status(403).json({
                success: false,
                message: "Admin college not assigned",
            });
        }

        if (!Number.isInteger(regulationId) || regulationId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid academic regulation ID",
            });
        }

        const regulation = await AcademicRegulation.findOne({
            where: {
                id: regulationId,
                college_id: collegeId,
            },
        });

        if (!regulation) {
            return res.status(404).json({
                success: false,
                message: "Academic regulation not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Academic regulation fetched successfully",
            data: regulation,
        });

    } catch (error) {
        console.error("Get Academic Regulation Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};


// ========================================
// UPDATE ACADEMIC REGULATION
// ========================================

exports.updateAcademicRegulation = async (req, res) => {
    try {
        const collegeId = Number(req.user?.college_id);
        const regulationId = Number(req.params.id);

        if (!collegeId) {
            return res.status(403).json({
                success: false,
                message: "Admin college not assigned",
            });
        }

        if (!Number.isInteger(regulationId) || regulationId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid academic regulation ID",
            });
        }

        const regulation = await AcademicRegulation.findOne({
            where: {
                id: regulationId,
                college_id: collegeId,
            },
        });

        if (!regulation) {
            return res.status(404).json({
                success: false,
                message: "Academic regulation not found",
            });
        }

        const {
            regulation_code,
            regulation_name,
            description,
            effective_from,
            is_active,
        } = req.body;

        const updates = {};

        // Regulation code
        if (regulation_code !== undefined) {
            const code = String(regulation_code).trim();

            if (!code || code.length > 50) {
                return res.status(400).json({
                    success: false,
                    message: "Valid regulation code is required",
                });
            }

            updates.regulation_code = code;
        }

        // Regulation name
        if (regulation_name !== undefined) {
            const name = String(regulation_name).trim();

            if (!name || name.length > 150) {
                return res.status(400).json({
                    success: false,
                    message: "Valid regulation name is required",
                });
            }

            updates.regulation_name = name;
        }

        // Description
        if (description !== undefined) {
            if (
                description !== null &&
                typeof description !== "string"
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Description must be valid text",
                });
            }

            updates.description =
                description === null ? null : description.trim() || null;
        }

        // Effective from date
        if (effective_from !== undefined) {
            if (effective_from === null || effective_from === "") {
                updates.effective_from = null;
            } else {
                const date = String(effective_from);

                const validDate =
                    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
                    !Number.isNaN(Date.parse(`${date}T00:00:00Z`)) &&
                    new Date(`${date}T00:00:00Z`)
                        .toISOString()
                        .startsWith(date);

                if (!validDate) {
                    return res.status(400).json({
                        success: false,
                        message: "Effective date must be a valid YYYY-MM-DD date",
                    });
                }

                updates.effective_from = date;
            }
        }

        // Active status
        if (is_active !== undefined) {
            if (
                ![true, false, 0, 1, "0", "1"].includes(is_active)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "is_active must be true or false",
                });
            }

            updates.is_active =
                is_active === true ||
                is_active === 1 ||
                is_active === "1";
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "At least one field is required to update",
            });
        }

        await regulation.update(updates);

        return res.status(200).json({
            success: true,
            message: "Academic regulation updated successfully",
            data: regulation,
        });

    } catch (error) {
        console.error("Update Academic Regulation Error:", error);

        if (error.name === "SequelizeUniqueConstraintError") {
            return res.status(409).json({
                success: false,
                message: "Academic regulation already exists",
            });
        }

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};


// ========================================
// DELETE ACADEMIC REGULATION
// ========================================

exports.deleteAcademicRegulation = async (req, res) => {
    try {
        const collegeId = Number(req.user?.college_id);
        const regulationId = Number(req.params.id);

        if (!collegeId) {
            return res.status(403).json({
                success: false,
                message: "Admin college not assigned",
            });
        }

        if (!Number.isInteger(regulationId) || regulationId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid academic regulation ID",
            });
        }

        const regulation = await AcademicRegulation.findOne({
            where: {
                id: regulationId,
                college_id: collegeId,
            },
        });

        if (!regulation) {
            return res.status(404).json({
                success: false,
                message: "Academic regulation not found",
            });
        }

        await regulation.destroy();

        return res.status(200).json({
            success: true,
            message: "Academic regulation deleted successfully",
        });

    } catch (error) {
        console.error("Delete Academic Regulation Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to delete academic regulation",
        });
    }
};

// ================================================
// PROGRAM REGULATIONS - GET BY ID
// ================================================

exports.getProgramRegulationById = async (req, res) => {
    try {
        const collegeId = Number(req.user?.college_id);
        const id = Number(req.params.id);

        if (!Number.isInteger(collegeId) || collegeId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid college information.",
            });
        }

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid program regulation ID.",
            });
        }

        const record = await ProgramRegulation.findByPk(id);

        if (!record) {
            return res.status(404).json({
                success: false,
                message: "Program regulation not found.",
            });
        }

        // Fetch related records belonging to this college
        const [program, regulation, session] = await Promise.all([
            DegreeProgram.findOne({
                where: {
                    id: record.program_id,
                    college_id: collegeId,
                },
            }),

            AcademicRegulation.findOne({
                where: {
                    id: record.regulation_id,
                    college_id: collegeId,
                },
            }),

            AcademicSession.findOne({
                where: {
                    id: record.academic_session_id,
                    college_id: collegeId,
                },
            }),
        ]);

        if (!program || !regulation || !session) {
            return res.status(404).json({
                success: false,
                message: "Related academic records not found.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Program regulation fetched successfully.",
            data: {
                id: record.id,
                program_id: record.program_id,
                regulation_id: record.regulation_id,
                academic_session_id: record.academic_session_id,
                is_active: record.is_active,

                program_name: program.program_name,
                regulation_code: regulation.regulation_code,
                regulation_name: regulation.regulation_name,
                academic_session_name: session.session_name,
            },
        });

    } catch (error) {
        console.error(
            "Get Program Regulation Error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Unable to fetch program regulation.",
            error: error.message,
        });
    }
};


// ================================================
// PROGRAM REGULATIONS - UPDATE
// ================================================

exports.updateProgramRegulation = async (req, res) => {
    try {
        const collegeId = Number(req.user?.college_id);
        const id = Number(req.params.id);

        if (!Number.isInteger(collegeId) || collegeId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid college information.",
            });
        }

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid program regulation ID.",
            });
        }

        const record = await ProgramRegulation.findByPk(id);

        if (!record) {
            return res.status(404).json({
                success: false,
                message: "Program regulation not found.",
            });
        }

        const {
            program_id,
            regulation_id,
            academic_session_id,
            is_active,
        } = req.body;

        const updateData = {};

        // Validate program
        if (program_id !== undefined) {
            const programId = Number(program_id);

            if (!Number.isInteger(programId) || programId <= 0) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid program ID.",
                });
            }

            const program = await DegreeProgram.findOne({
                where: {
                    id: programId,
                    college_id: collegeId,
                },
            });

            if (!program) {
                return res.status(404).json({
                    success: false,
                    message: "Degree program not found.",
                });
            }

            updateData.program_id = programId;
        }

        // Validate regulation
        if (regulation_id !== undefined) {
            const regulationId = Number(regulation_id);

            if (
                !Number.isInteger(regulationId) ||
                regulationId <= 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid regulation ID.",
                });
            }

            const regulation = await AcademicRegulation.findOne({
                where: {
                    id: regulationId,
                    college_id: collegeId,
                },
            });

            if (!regulation) {
                return res.status(404).json({
                    success: false,
                    message: "Academic regulation not found.",
                });
            }

            updateData.regulation_id = regulationId;
        }

        // Validate academic session
        if (academic_session_id !== undefined) {
            const sessionId = Number(academic_session_id);

            if (
                !Number.isInteger(sessionId) ||
                sessionId <= 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid academic session ID.",
                });
            }

            const session = await AcademicSession.findOne({
                where: {
                    id: sessionId,
                    college_id: collegeId,
                },
            });

            if (!session) {
                return res.status(404).json({
                    success: false,
                    message: "Academic session not found.",
                });
            }

            updateData.academic_session_id = sessionId;
        }

        // Validate active status
        if (is_active !== undefined) {
            if (
                ![
                    true,
                    false,
                    1,
                    0,
                    "1",
                    "0",
                ].includes(is_active)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid active status.",
                });
            }

            updateData.is_active =
                is_active === true ||
                is_active === 1 ||
                is_active === "1";
        }

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                success: false,
                message: "Please provide at least one field to update.",
            });
        }

        await record.update(updateData);

        // Fetch updated related names
        const [program, regulation, session] = await Promise.all([
            DegreeProgram.findOne({
                where: {
                    id: record.program_id,
                    college_id: collegeId,
                },
            }),

            AcademicRegulation.findOne({
                where: {
                    id: record.regulation_id,
                    college_id: collegeId,
                },
            }),

            AcademicSession.findOne({
                where: {
                    id: record.academic_session_id,
                    college_id: collegeId,
                },
            }),
        ]);

        return res.status(200).json({
            success: true,
            message: "Program regulation updated successfully.",
            data: {
                id: record.id,
                program_id: record.program_id,
                regulation_id: record.regulation_id,
                academic_session_id: record.academic_session_id,
                is_active: record.is_active,

                program_name: program?.program_name || "",
                regulation_code: regulation?.regulation_code || "",
                regulation_name: regulation?.regulation_name || "",
                academic_session_name: session?.session_name || "",
            },
        });

    } catch (error) {
        console.error(
            "Update Program Regulation Error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Unable to update program regulation.",
            error: error.message,
        });
    }
};


// ================================================
// PROGRAM REGULATIONS - DELETE
// ================================================

exports.deleteProgramRegulation = async (req, res) => {
    try {
        const collegeId = Number(req.user?.college_id);
        const id = Number(req.params.id);

        if (!Number.isInteger(collegeId) || collegeId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid college information.",
            });
        }

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid program regulation ID.",
            });
        }

        const record = await ProgramRegulation.findByPk(id);

        if (!record) {
            return res.status(404).json({
                success: false,
                message: "Program regulation not found.",
            });
        }

        // Verify that the record belongs to the admin's college
        const [program, regulation, session] = await Promise.all([
            DegreeProgram.findOne({
                where: {
                    id: record.program_id,
                    college_id: collegeId,
                },
            }),

            AcademicRegulation.findOne({
                where: {
                    id: record.regulation_id,
                    college_id: collegeId,
                },
            }),

            AcademicSession.findOne({
                where: {
                    id: record.academic_session_id,
                    college_id: collegeId,
                },
            }),
        ]);

        if (!program || !regulation || !session) {
            return res.status(404).json({
                success: false,
                message: "Program regulation not found for this college.",
            });
        }

        await record.destroy();

        return res.status(200).json({
            success: true,
            message: "Program regulation deleted successfully.",
        });

    } catch (error) {
        console.error(
            "Delete Program Regulation Error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Unable to delete program regulation.",
            error: error.message,
        });
    }
};
