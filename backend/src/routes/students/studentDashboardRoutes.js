
const express = require("express");
const router = express.Router();

const {
    verifyToken,
    allowRoles,
} = require("../../middleware/authMiddleware");

const {
    getStudentDashboardProfile,
} = require("../../controllers/students/studentDashboardController");

router.get(
    "/profile",
    verifyToken,
    allowRoles("student"),
    getStudentDashboardProfile
);

module.exports = router;
