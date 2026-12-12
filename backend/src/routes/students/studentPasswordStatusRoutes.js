
const express = require("express");
const router = express.Router();

const {
    verifyToken,
    allowRoles,
} = require("../../middleware/authMiddleware");

const {
    getStudentPasswordStatus,
} = require(
    "../../controllers/students/studentPasswordStatusController"
);

router.get(
    "/password-status",
    verifyToken,
    allowRoles("admin"),
    getStudentPasswordStatus
);

module.exports = router;
