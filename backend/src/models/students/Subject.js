const { DataTypes } = require("sequelize");
const sequelize = require("../../config/database");

const Subject = sequelize.define(
    "Subject",
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },

        semester_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        subject_code: {
            type: DataTypes.STRING(50),
            allowNull: false,
        },

        subject_name: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },

        subject_type: {
            type: DataTypes.STRING(50),
            allowNull: true,
            defaultValue: "THEORY",
        },

        credits: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: true,
            defaultValue: 0.00,
        },

        max_marks: {
            type: DataTypes.DECIMAL(7, 2),
            allowNull: false,
        },

        min_pass_marks: {
            type: DataTypes.DECIMAL(7, 2),
            allowNull: false,
        },

        is_active: {
            type: DataTypes.BOOLEAN,
            allowNull: true,
            defaultValue: true,
        },
    },
    {
        tableName: "subjects",
        timestamps: true,
        createdAt: "created_at",
        updatedAt: "updated_at",
    },
    
    
);

module.exports = Subject;