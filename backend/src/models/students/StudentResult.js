const { DataTypes } = require("sequelize");
const sequelize = require("../../config/database");

const StudentResult = sequelize.define(
    "StudentResult",
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },

        student_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        semester_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        academic_session_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        upload_batch_id: {
            type: DataTypes.INTEGER,
            allowNull: true,
        },

        examination_name: {
            type: DataTypes.STRING(150),
            allowNull: false,
        },

        examination_date: {
            type: DataTypes.DATEONLY,
            allowNull: true,
        },

        total_marks_obtained: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: true,
            defaultValue: 0.00,
        },

        maximum_marks: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: true,
            defaultValue: 0.00,
        },

        percentage: {
            type: DataTypes.DECIMAL(6, 2),
            allowNull: true,
        },

        sgpa: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: true,
        },

        cgpa: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: true,
        },

        grade: {
            type: DataTypes.STRING(10),
            allowNull: true,
        },

        result_status: {
            type: DataTypes.STRING(30),
            allowNull: true,
            defaultValue: "PENDING",
        },

        publication_status: {
            type: DataTypes.STRING(30),
            allowNull: true,
            defaultValue: "DRAFT",
        },

        published_at: {
            type: DataTypes.DATE,
            allowNull: true,
        },

        remarks: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
    },
    {
        tableName: "student_results",
        timestamps: true,
        createdAt: "created_at",
        updatedAt: "updated_at",
    }
);

module.exports = StudentResult;