const XLSX = require("xlsx");

const downloadStudentTemplate = async (req, res) => {
    try {
        const headers = [
            "first_name",
            "last_name",
            "email",
            "phone",
            "date_of_birth",
            "gender",
            "department_name",
            "program_name",
            "academic_session",
            "regulation_code",
            "section_name",
            "roll_number",
            "registration_number",
            "admission_date",
            "current_year",
            "current_semester",
            "father_name",
            "mother_name",
            "guardian_phone",
            "emergency_contact",
            "address",
        ];

        const sampleData = [
            [
                "Sample",
                "Student",
                "sample.student.9001@example.com",
                "9876509001",
                "2005-05-15",
                "Male",
                "Computer Science",
                "B.Sc Computer Science",
                "2026-2029",
                "R26",
                "",
                "CS20269001",
                "MVN20269001",
                "2026-06-15",
                1,
                1,
                "Sample Father",
                "Sample Mother",
                "9876509002",
                "9876509003",
                "Hyderabad",
            ],
        ];

        const workbook = XLSX.utils.book_new();

        const worksheet = XLSX.utils.aoa_to_sheet([
            headers,
            ...sampleData,
        ]);

        worksheet["!cols"] = headers.map((header) => ({
            wch:
                header === "email" ? 38 :
                header === "address" ? 45 :
                header === "program_name" ? 32 :
                header === "registration_number" ? 26 :
                22,
        }));

        worksheet["!autofilter"] = {
            ref: worksheet["!ref"],
        };

        XLSX.utils.book_append_sheet(
            workbook,
            worksheet,
            "Students"
        );

        const instructions = [
            ["MVN DEGREE COLLEGE"],
            ["STUDENT BULK REGISTRATION TEMPLATE"],
            [],
            ["Field", "Instructions"],
            ["first_name", "Required"],
            ["last_name", "Required"],
            ["email", "Required. Must be unique"],
            ["phone", "Enter as text"],
            ["date_of_birth", "YYYY-MM-DD"],
            ["gender", "Male / Female / Other"],
            ["department_name", "Existing department name"],
            ["program_name", "Existing degree program name"],
            ["academic_session", "Existing academic session"],
            ["regulation_code", "Configured regulation, e.g. R26"],
            ["section_name", "Configured section or leave blank"],
            ["roll_number", "Required. Must be unique"],
            ["registration_number", "Required. Must be unique"],
            ["admission_date", "YYYY-MM-DD"],
            ["current_year", "Configured academic year"],
            ["current_semester", "Configured semester number"],
            ["father_name", "Optional"],
            ["mother_name", "Optional"],
            ["guardian_phone", "Optional"],
            ["emergency_contact", "Optional"],
            ["address", "Optional"],
            [],
            ["IMPORTANT"],
            ["Replace the sample student before uploading."],
            ["Do not rename the column headings."],
            ["Use actual configured academic values."],
            ["Student enrollment is created automatically."],
            ["Maximum 500 students per upload."],
        ];

        const instructionSheet =
            XLSX.utils.aoa_to_sheet(instructions);

        instructionSheet["!cols"] = [
            { wch: 65 },
            { wch: 65 },
        ];

        XLSX.utils.book_append_sheet(
            workbook,
            instructionSheet,
            "Instructions"
        );

        const buffer = XLSX.write(workbook, {
            type: "buffer",
            bookType: "xlsx",
        });

        res.setHeader(
            "Content-Disposition",
            'attachment; filename="student_bulk_upload_template.xlsx"'
        );

        res.setHeader(
            "Content-Type",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        );

        return res.send(buffer);

    } catch (error) {
        console.error("Download template error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to download student template",
        });
    }
};

module.exports = {
    downloadStudentTemplate,
};