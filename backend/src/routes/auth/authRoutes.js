
const express = require("express");
const router = express.Router();

const {
    adminLogin,
    studentLogin,
    facultyLogin,
} = require("../../controllers/auth/authController");

const {
    registerUser,
} = require("../../controllers/registrationController");

const {
    verifyToken,
    allowRoles,
} = require("../../middleware/authMiddleware");

const {
    loginValidation,
} = require("../../validators/authValidator");

// REGISTER
router.post("/register", registerUser);

// ADMIN LOGIN
router.post(
    "/admin/login",
    adminLogin
);

// STUDENT LOGIN
// Use student-specific validation because students
// log in with registration numbers, not email.
const studentLoginValidation = (req, res, next) => {
    const identifier =
        req.body?.identifier ||
        req.body?.regNumber;

    if (
        typeof identifier !== "string" ||
        !identifier.trim()
    ) {
        return res.status(400).json({
            success: false,
            message: "Registration number is required",
        });
    }

    if (
        typeof req.body?.password !== "string" ||
        !req.body.password
    ) {
        return res.status(400).json({
            success: false,
            message: "Password is required",
        });
    }

    next();
};

router.post(
    "/student/login",
    studentLoginValidation,
    studentLogin
);

// FACULTY LOGIN
router.post(
    "/faculty/login",
    loginValidation,
    facultyLogin
);

// GET LOGGED-IN USER
router.get(
    "/me",
    verifyToken,
    allowRoles("admin", "faculty", "student"),
    (req, res) => {
        return res.status(200).json({
            success: true,
            message: "User profile fetched successfully",
            data: req.user,
        });
    }
);

module.exports = router;
