
const express = require("express");
const router = express.Router();

const {
    checkStudent,
    issueCode,
    setupPassword,
} = require("../../controllers/auth/studentPasswordController");

const {
    verifyToken,
    allowRoles,
} = require("../../middleware/authMiddleware");

// Student checks registration number.
router.post("/check", checkStudent);

// Student submits admin-issued code and new password.
router.post("/setup-password", setupPassword);

// Only an authenticated admin can issue codes.
router.post(
    "/issue-code",
    verifyToken,
    allowRoles("admin"),
    issueCode
);

module.exports = router;
