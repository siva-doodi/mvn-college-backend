const { DataTypes } = require("sequelize");
const sequelize = require("../../config/database");

const SubjectResult = sequelize.define(
    "SubjectResult",
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },

        student_result_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        subject_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        internal_marks: {
            type: DataTypes.DECIMAL(7, 2),
            allowNull: true,
            defaultValue: 0.00,
        },

        external_marks: {
            type: DataTypes.DECIMAL(7, 2),
            allowNull: true,
            defaultValue: 0.00,
        },

        practical_marks: {
            type: DataTypes.DECIMAL(7, 2),
            allowNull: true,
            defaultValue: 0.00,
        },

        total_marks: {
            type: DataTypes.DECIMAL(7, 2),
            allowNull: false,
        },

        maximum_marks: {
            type: DataTypes.DECIMAL(7, 2),
            allowNull: false,
        },

        grade: {
            type: DataTypes.STRING(10),
            allowNull: true,
        },

        grade_points: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: true,
        },

        result_status: {
            type: DataTypes.STRING(30),
            allowNull: true,
            defaultValue: "PENDING",
        },

        remarks: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
    },
    {
        tableName: "subject_results",
        timestamps: true,
        createdAt: "created_at",
        updatedAt: "updated_at",
    }
);

module.exports = SubjectResult;