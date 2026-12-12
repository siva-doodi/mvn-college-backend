
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const { Op } = require("sequelize");

const Student = require("../../models/students/Student");
const User = require("../../models/students/User");

const CODE_LIFETIME_MS = 30 * 60 * 1000;
const MAX_ATTEMPTS = 5;

const clean = (value) =>
    String(value ?? "").trim();

const hashCode = (code) =>
    crypto
        .createHash("sha256")
        .update(code)
        .digest("hex");

async function findStudent(regNumber) {
    const student = await Student.findOne({
        where: {
            registration_number: regNumber,
            is_active: true,
            status: "ACTIVE",
        },
    });

    if (!student) return null;

    const user = await User.findOne({
        where: {
            id: student.user_id,
            role: "student",
            is_active: true,
            status: "active",
        },
    });

    if (!user) return null;

    return { student, user };
}

// POST /api/auth/student/check
const checkStudent = async (req, res, next) => {
    try {
        const regNumber = clean(req.body?.regNumber);

        if (!regNumber || regNumber.length > 100) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid registration number",
            });
        }

        const account = await findStudent(regNumber);

        if (!account) {
            return res.status(404).json({
                success: false,
                message: "Registration number not found",
            });
        }

        return res.json({
            success: true,
            data: {
                hasPassword: Boolean(
                    account.user.student_password_setup
                ),
            },
        });
    } catch (error) {
        next(error);
    }
};

// POST /api/auth/student/issue-code
// Protected by verifyToken + allowRoles("admin").
const issueCode = async (req, res, next) => {
    try {
        const regNumber = clean(req.body?.regNumber);
        const purpose = clean(req.body?.purpose);

        if (!["setup", "reset"].includes(purpose)) {
            return res.status(400).json({
                success: false,
                message: "Invalid code purpose",
            });
        }

        const adminId =
            req.user?.id ?? req.user?.sub;

        if (!adminId) {
            return res.status(401).json({
                success: false,
                message: "Admin session is invalid",
            });
        }

        const admin = await User.findByPk(adminId);

        if (
            !admin ||
            admin.role !== "admin" ||
            admin.status !== "active" ||
            !admin.is_active ||
            !admin.college_id
        ) {
            return res.status(403).json({
                success: false,
                message: "Authorized college admin required",
            });
        }

        const account = await findStudent(regNumber);

        if (
            !account ||
            Number(account.student.college_id) !==
                Number(admin.college_id)
        ) {
            return res.status(404).json({
                success: false,
                message: "Student not found in your college",
            });
        }

        const { user, student } = account;

        if (purpose === "setup" && user.student_password_setup) {
            return res.status(409).json({
                success: false,
                message: "Student already has a password",
            });
        }

        if (purpose === "reset" && !user.student_password_setup) {
            return res.status(409).json({
                success: false,
                message: "Issue a setup code instead",
            });
        }

        // 256-bit random secret, displayed to admin once.
        const code = crypto.randomBytes(32).toString("hex");
        const codeHash = hashCode(code);
        const expiresAt = new Date(
            Date.now() + CODE_LIFETIME_MS
        );

        await user.update({
            student_activation_code_hash: codeHash,
            student_activation_expires_at: expiresAt,
            student_activation_attempts: 0,
        });

        // Never log the code or store it in plaintext.
        return res.status(200).json({
            success: true,
            message: "One-time code issued successfully",
            data: {
                registration_number:
                    student.registration_number,
                purpose,
                code,
                expires_at: expiresAt,
            },
        });
    } catch (error) {
        next(error);
    }
};

// POST /api/auth/student/setup-password
// Works for both first-time setup and approved reset.
const setupPassword = async (req, res, next) => {
    try {
        const regNumber = clean(req.body?.regNumber);
        const code = clean(req.body?.code);
        const password = req.body?.password;

        if (!regNumber || regNumber.length > 100) {
            return res.status(400).json({
                success: false,
                message: "Invalid registration number",
            });
        }

        if (
            typeof password !== "string" ||
            password.length < 8 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Password must be at least 8 characters and at most 72 UTF-8 bytes",
            });
        }

        if (!/^[0-9a-f]{64}$/.test(code)) {
            return res.status(400).json({
                success: false,
                message: "Valid one-time code is required",
            });
        }

        const account = await findStudent(regNumber);

        if (!account) {
            return res.status(400).json({
                success: false,
                message: "Invalid student credentials",
            });
        }

        const { user } = account;

        if (
            !user.student_activation_code_hash ||
            !user.student_activation_expires_at ||
            new Date(user.student_activation_expires_at) <=
                new Date()
        ) {
            return res.status(400).json({
                success: false,
                message: "Code is invalid or expired",
            });
        }

        if (
            Number(user.student_activation_attempts) >=
            MAX_ATTEMPTS
        ) {
            return res.status(429).json({
                success: false,
                message:
                    "Too many attempts. Contact your administrator.",
            });
        }

        const suppliedHash = hashCode(code);

        const supplied = Buffer.from(suppliedHash, "hex");
        const expected = Buffer.from(
            user.student_activation_code_hash,
            "hex"
        );

        const valid =
            supplied.length === expected.length &&
            crypto.timingSafeEqual(supplied, expected);

        if (!valid) {
            await User.increment(
                "student_activation_attempts",
                {
                    by: 1,
                    where: {
                        id: user.id,
                        student_activation_code_hash:
                            user.student_activation_code_hash,
                        student_activation_attempts: {
                            [Op.lt]: MAX_ATTEMPTS,
                        },
                    },
                }
            );

            return res.status(400).json({
                success: false,
                message: "Invalid or expired code",
            });
        }

        const passwordHash = await bcrypt.hash(
            password,
            12
        );

        // One-time atomic update:
        // Only one request can consume this code.
        const [updated] = await User.update(
            {
                password: passwordHash,
                student_password_setup: true,
                student_password_created_at:
                    user.student_password_created_at ||
                    new Date(),
                student_password_reset_required: false,
                student_activation_code_hash: null,
                student_activation_expires_at: null,
                student_activation_attempts: 0,
            },
            {
                where: {
                    id: user.id,
                    role: "student",
                    status: "active",
                    is_active: true,
                    student_activation_code_hash:
                        suppliedHash,
                    student_activation_expires_at: {
                        [Op.gt]: new Date(),
                    },
                    student_activation_attempts: {
                        [Op.lt]: MAX_ATTEMPTS,
                    },
                },
            }
        );

        if (updated !== 1) {
            return res.status(409).json({
                success: false,
                message:
                    "Code already used or expired. Contact admin.",
            });
        }

        return res.status(200).json({
            success: true,
            message:
                "Password saved successfully. Please log in.",
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    checkStudent,
    issueCode,
    setupPassword,
};
