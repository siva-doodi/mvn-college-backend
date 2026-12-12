const { DataTypes } = require("sequelize");
const sequelize = require("../../config/database");

const DegreeProgram = sequelize.define(
    "DegreeProgram",
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },

        college_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        department_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        program_name: {
            type: DataTypes.STRING(150),
            allowNull: false,
        },

        program_code: {
            type: DataTypes.STRING(50),
            allowNull: false,
        },

        degree_type: {
            type: DataTypes.STRING(50),
            allowNull: false,
        },

        duration_years: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 3,
        },

        semesters_per_year: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 2,
        },

        total_semesters: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 6,
        },

        description: {
            type: DataTypes.TEXT,
            allowNull: true,
        },

        is_active: {
            type: DataTypes.BOOLEAN,
            allowNull: true,
            defaultValue: true,
        },
    },
    {
        tableName: "degree_programs",
        timestamps: true,
        createdAt: "created_at",
        updatedAt: "updated_at",
    }
);

module.exports = DegreeProgram;