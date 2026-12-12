const { body, validationResult } = require("express-validator");

const loginValidation = [
    body("identifier")
        .trim()
        .notEmpty()
        .withMessage("Email or register number is required"),

    body("password")
        .notEmpty()
        .withMessage("Password is required"),

    (req, res, next) => {
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: "Validation failed",
                errors: errors.array().map((error) => ({
                    field: error.path,
                    message: error.msg,
                })),
            });
        }

        next();
    },
];

module.exports = { loginValidation };