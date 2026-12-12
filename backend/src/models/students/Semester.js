const { DataTypes } = require("sequelize");
const sequelize = require("../../config/database");

const Semester = sequelize.define(
    "Semester",
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },

        program_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        year_number: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        semester_number: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        semester_name: {
            type: DataTypes.STRING(100),
            allowNull: false,
        },

        is_active: {
            type: DataTypes.BOOLEAN,
            allowNull: true,
            defaultValue: true,
        },
    },
    {
        tableName: "semesters",
        timestamps: true,
        createdAt: "created_at",
        updatedAt: "updated_at",
    }
);

module.exports = Semester;