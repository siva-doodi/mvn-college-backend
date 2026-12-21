
const express = require("express");
const router = express.Router();

const {
    verifyToken,
    allowRoles,
} = require("../../middleware/authMiddleware");

const academicsetupController = require(
    "../../controllers/master/academicsetupController"
);

// Admin authentication
router.use(verifyToken, allowRoles("admin"));

// ========================================
// EXAM TYPES
// ========================================

// GET exam type by ID
router.get(
    "/exam-types/:id",
    academicsetupController.getExamTypeById
);

// UPDATE exam type
router.put(
    "/exam-types/:id",
    academicsetupController.updateExamType
);

// DELETE exam type
router.delete(
    "/exam-types/:id",
    academicsetupController.deleteExamType
);

// ========================================
// ACADEMIC REGULATIONS
// ========================================

// GET academic regulation by ID
router.get(
    "/academic-regulations/:id",
    academicsetupController.getAcademicRegulationById
);

// UPDATE academic regulation
router.put(
    "/academic-regulations/:id",
    academicsetupController.updateAcademicRegulation
);

// DELETE academic regulation
router.delete(
    "/academic-regulations/:id",
    academicsetupController.deleteAcademicRegulation
);

// ========================================
// PROGRAM REGULATIONS
// ========================================

// GET program regulation by ID
router.get(
    "/program-regulations/:id",
    academicsetupController.getProgramRegulationById
);

// UPDATE program regulation by ID
router.put(
    "/program-regulations/:id",
    academicsetupController.updateProgramRegulation
);

// DELETE program regulation by ID
router.delete(
    "/program-regulations/:id",
    academicsetupController.deleteProgramRegulation
);

module.exports = router;
