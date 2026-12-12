
const bcrypt = require("bcryptjs");
const { Op } = require("sequelize");

const User = require("../../models/auth/authModel");
const Student = require("../../models/students/Student");

const generateToken = require("../../utils/generateToken");

const login = (role) => {
    return async (req, res, next) => {
        try {
            const {
                identifier,
                regNumber,
                email,
                password,
            } = req.body || {};

            const loginIdentifier = String(
                identifier || regNumber || email || ""
            ).trim();

            if (!loginIdentifier) {
                return res.status(400).json({
                    success: false,
                    message:
                        role === "student"
                            ? "Registration number is required"
                            : "Email or register number is required",
                });
            }

            if (
                typeof password !== "string" ||
                !password
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Password is required",
                });
            }

            let user = null;
            let student = null;

            if (role === "student") {
                // Registration number belongs to students table.
                student = await Student.findOne({
                    where: {
                        registration_number:
                            loginIdentifier,
                    },
                });

                if (!student) {
                    return res.status(401).json({
                        success: false,
                        message:
                            "Invalid registration number or password",
                    });
                }

                // Find linked user account.
                user = await User.findOne({
                    where: {
                        id: student.user_id,
                        role: "student",
                    },
                });
            } else {
                // Existing admin/faculty lookup.
                user = await User.findOne({
                    where: {
                        role,
                        [Op.or]: [
                            {
                                email:
                                    loginIdentifier.toLowerCase(),
                            },
                            {
                                register_number:
                                    loginIdentifier,
                            },
                        ],
                    },
                });
            }

            if (!user) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid login credentials",
                });
            }

            // ACCOUNT STATUS
            if (
                user.status !== "active" ||
                !user.is_active
            ) {
                return res.status(403).json({
                    success: false,
                    message:
                        "Your account is inactive. Contact administrator.",
                });
            }

            // STUDENT STATUS
            if (
                role === "student" &&
                (
                    !student.is_active ||
                    student.status !== "ACTIVE"
                )
            ) {
                return res.status(403).json({
                    success: false,
                    message: "Student account is inactive",
                });
            }

            // FIRST-TIME STUDENT PASSWORD CHECK
            if (
                role === "student" &&
                !user.student_password_setup
            ) {
                return res.status(403).json({
                    success: false,
                    message:
                        "Please create your password first",
                });
            }

            // VERIFY HASHED PASSWORD
            const isPasswordValid =
                await bcrypt.compare(
                    password,
                    user.password
                );

            if (!isPasswordValid) {
                return res.status(401).json({
                    success: false,
                    message:
                        "Invalid registration number or password",
                });
            }

            // UPDATE LAST LOGIN
            await user.update({
                last_login: new Date(),
            });

            // GENERATE JWT
            const token = generateToken(user);

            return res.status(200).json({
                success: true,
                message: `${role} login successful`,
                data: {
                    token,
                    user: {
                        id: user.id,
                        register_number:
                            student?.registration_number ||
                            user.register_number,
                        name: user.name,
                        email: user.email,
                        role: user.role,
                        college_id: user.college_id,
                        profile_image: user.profile_image,
                    },
                },
            });
        } catch (error) {
            console.error(
                `${role} Login Error:`,
                error
            );
            next(error);
        }
    };
};

module.exports = {
    adminLogin: login("admin"),
    studentLogin: login("student"),
    facultyLogin: login("faculty"),
};
