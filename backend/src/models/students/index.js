const College = require("./College");
const User = require("./User");
const Department = require("./Department");
const DegreeProgram = require("./DegreeProgram");
const AcademicSession = require("./AcademicSession");
const Semester = require("./Semester");

const Subject = require("./Subject");
const Student = require("./Student");
const ResultUploadBatch = require("./ResultUploadBatch");
const StudentResult = require("./StudentResult");
const SubjectResult = require("./SubjectResult");

// ========================================
// COLLEGE RELATIONSHIPS
// ========================================

College.hasMany(User, {
    foreignKey: "college_id",
    as: "users",
});

User.belongsTo(College, {
    foreignKey: "college_id",
    as: "college",
});

College.hasMany(Department, {
    foreignKey: "college_id",
    as: "departments",
});

Department.belongsTo(College, {
    foreignKey: "college_id",
    as: "college",
});

College.hasMany(DegreeProgram, {
    foreignKey: "college_id",
    as: "programs",
});

DegreeProgram.belongsTo(College, {
    foreignKey: "college_id",
    as: "college",
});

College.hasMany(AcademicSession, {
    foreignKey: "college_id",
    as: "academic_sessions",
});

AcademicSession.belongsTo(College, {
    foreignKey: "college_id",
    as: "college",
});

// ========================================
// DEPARTMENT RELATIONSHIPS
// ========================================

Department.hasMany(DegreeProgram, {
    foreignKey: "department_id",
    as: "programs",
});

DegreeProgram.belongsTo(Department, {
    foreignKey: "department_id",
    as: "department",
});

// ========================================
// DEGREE PROGRAM RELATIONSHIPS
// ========================================

DegreeProgram.hasMany(Semester, {
    foreignKey: "program_id",
    as: "semesters",
});

Semester.belongsTo(DegreeProgram, {
    foreignKey: "program_id",
    as: "program",
});

// ========================================
// SEMESTER - SUBJECT RELATIONSHIPS
// ========================================

Semester.hasMany(Subject, {
    foreignKey: "semester_id",
    as: "subjects",
});

Subject.belongsTo(Semester, {
    foreignKey: "semester_id",
    as: "semester",
});

// ========================================
// STUDENT RELATIONSHIPS
// ========================================

User.hasOne(Student, {
    foreignKey: "user_id",
    as: "student_profile",
});

Student.belongsTo(User, {
    foreignKey: "user_id",
    as: "user",
});

College.hasMany(Student, {
    foreignKey: "college_id",
    as: "students",
});

Student.belongsTo(College, {
    foreignKey: "college_id",
    as: "college",
});

Department.hasMany(Student, {
    foreignKey: "department_id",
    as: "students",
});

Student.belongsTo(Department, {
    foreignKey: "department_id",
    as: "department",
});

DegreeProgram.hasMany(Student, {
    foreignKey: "program_id",
    as: "students",
});

Student.belongsTo(DegreeProgram, {
    foreignKey: "program_id",
    as: "program",
});

AcademicSession.hasMany(Student, {
    foreignKey: "academic_session_id",
    as: "students",
});

Student.belongsTo(AcademicSession, {
    foreignKey: "academic_session_id",
    as: "academic_session",
});

// ========================================
// RESULT UPLOAD BATCH RELATIONSHIPS
// ========================================

College.hasMany(ResultUploadBatch, {
    foreignKey: "college_id",
    as: "result_upload_batches",
});

ResultUploadBatch.belongsTo(College, {
    foreignKey: "college_id",
    as: "college",
});

DegreeProgram.hasMany(ResultUploadBatch, {
    foreignKey: "program_id",
    as: "result_upload_batches",
});

ResultUploadBatch.belongsTo(DegreeProgram, {
    foreignKey: "program_id",
    as: "program",
});

Semester.hasMany(ResultUploadBatch, {
    foreignKey: "semester_id",
    as: "result_upload_batches",
});

ResultUploadBatch.belongsTo(Semester, {
    foreignKey: "semester_id",
    as: "semester",
});

AcademicSession.hasMany(ResultUploadBatch, {
    foreignKey: "academic_session_id",
    as: "result_upload_batches",
});

ResultUploadBatch.belongsTo(AcademicSession, {
    foreignKey: "academic_session_id",
    as: "academic_session",
});

User.hasMany(ResultUploadBatch, {
    foreignKey: "uploaded_by_id",
    as: "uploaded_result_batches",
});

ResultUploadBatch.belongsTo(User, {
    foreignKey: "uploaded_by_id",
    as: "uploaded_by",
});

// ========================================
// STUDENT RESULT RELATIONSHIPS
// ========================================

Student.hasMany(StudentResult, {
    foreignKey: "student_id",
    as: "results",
});

StudentResult.belongsTo(Student, {
    foreignKey: "student_id",
    as: "student",
});

Semester.hasMany(StudentResult, {
    foreignKey: "semester_id",
    as: "student_results",
});

StudentResult.belongsTo(Semester, {
    foreignKey: "semester_id",
    as: "semester",
});

AcademicSession.hasMany(StudentResult, {
    foreignKey: "academic_session_id",
    as: "student_results",
});

StudentResult.belongsTo(AcademicSession, {
    foreignKey: "academic_session_id",
    as: "academic_session",
});

ResultUploadBatch.hasMany(StudentResult, {
    foreignKey: "upload_batch_id",
    as: "student_results",
});

StudentResult.belongsTo(ResultUploadBatch, {
    foreignKey: "upload_batch_id",
    as: "upload_batch",
});

// ========================================
// SUBJECT RESULT RELATIONSHIPS
// ========================================

StudentResult.hasMany(SubjectResult, {
    foreignKey: "student_result_id",
    as: "subject_results",
});

SubjectResult.belongsTo(StudentResult, {
    foreignKey: "student_result_id",
    as: "student_result",
});

Subject.hasMany(SubjectResult, {
    foreignKey: "subject_id",
    as: "subject_results",
});

SubjectResult.belongsTo(Subject, {
    foreignKey: "subject_id",
    as: "subject",
});

// ========================================
// EXPORT ALL MODELS
// ========================================

module.exports = {
    College,
    User,
    Department,
    DegreeProgram,
    AcademicSession,
    Semester,
    Subject,
    Student,
    ResultUploadBatch,
    StudentResult,
    SubjectResult,
};