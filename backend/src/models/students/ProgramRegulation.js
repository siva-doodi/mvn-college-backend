
const { DataTypes } = require("sequelize");
const sequelize = require("../../config/database");

const ProgramRegulation = sequelize.define(
    "ProgramRegulation",
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false,
        },

        program_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        regulation_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        academic_session_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        is_active: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
        },

        created_at: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
        },

        updated_at: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
        },
    },
    {
        tableName: "program_regulations",
        timestamps: false,
    }
);

module.exports = ProgramRegulation;
