
const Student = require("../../models/students/Student");
const User = require("../../models/auth/authModel");

const getStudentDashboardProfile = async (req, res, next) => {
    try {
        const userId = req.user?.id ?? req.user?.sub;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }

        const user = await User.findOne({
            where: {
                id: userId,
                role: "student",
                status: "active",
                is_active: true,
            },
        });

        if (!user) {
            return res.status(403).json({
                success: false,
                message: "Student account not available",
            });
        }

        const student = await Student.findOne({
            where: {
                user_id: user.id,
                is_active: true,
                status: "ACTIVE",
            },
        });

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student profile not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Student profile fetched successfully",
            data: {
                id: student.id,
                name: [student.first_name, student.last_name]
                    .filter(Boolean)
                    .join(" "),
                email: user.email,
                registration_number:
                    student.registration_number,
                roll_number: student.roll_number,
                college_id: student.college_id,
                department_id: student.department_id,
                program_id: student.program_id,
                academic_session_id:
                    student.academic_session_id,
                current_year: student.current_year,
                current_semester:
                    student.current_semester,
                admission_date: student.admission_date,
            },
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getStudentDashboardProfile,
};
