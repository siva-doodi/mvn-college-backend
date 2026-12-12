const { DataTypes } = require("sequelize");
const sequelize = require("../../config/database");

const AcademicSession = sequelize.define(
    "AcademicSession",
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

        session_name: {
            type: DataTypes.STRING(50),
            allowNull: false,
        },

        start_date: {
            type: DataTypes.DATEONLY,
            allowNull: false,
        },

        end_date: {
            type: DataTypes.DATEONLY,
            allowNull: false,
        },

        is_current: {
            type: DataTypes.BOOLEAN,
            allowNull: true,
            defaultValue: false,
        },

        is_active: {
            type: DataTypes.BOOLEAN,
            allowNull: true,
            defaultValue: true,
        },
    },
    {
        tableName: "academic_sessions",
        timestamps: true,
        createdAt: "created_at",
        updatedAt: "updated_at",
    }
);

module.exports = AcademicSession;