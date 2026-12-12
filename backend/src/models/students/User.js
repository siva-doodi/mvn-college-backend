
const { DataTypes } = require("sequelize");
const sequelize = require("../../config/database");

const User = sequelize.define(
    "User",
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },

        register_number: {
            type: DataTypes.STRING(50),
            allowNull: true,
            unique: true,
        },

        name: {
            type: DataTypes.STRING(150),
            allowNull: false,
        },

        email: {
            type: DataTypes.STRING(150),
            allowNull: false,
            unique: true,
        },

        password: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },

        role: {
            type: DataTypes.ENUM(
                "admin",
                "faculty",
                "student"
            ),
            allowNull: false,
            defaultValue: "student",
        },

        college_id: {
            type: DataTypes.INTEGER,
            allowNull: true,
        },

        profile_image: {
            type: DataTypes.STRING(500),
            allowNull: true,
        },

        status: {
            type: DataTypes.ENUM(
                "active",
                "inactive",
                "blocked"
            ),
            allowNull: false,
            defaultValue: "active",
        },

        email_verified: {
            type: DataTypes.BOOLEAN,
            allowNull: true,
            defaultValue: false,
        },

        last_login: {
            type: DataTypes.DATE,
            allowNull: true,
        },

        is_active: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
        },

        // Has the student created a password?
        student_password_setup: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false,
        },

        // Date of first password creation
        student_password_created_at: {
            type: DataTypes.DATE,
            allowNull: true,
            defaultValue: null,
        },

        // Hashed one-time setup/reset code
        student_activation_code_hash: {
            type: DataTypes.STRING(255),
            allowNull: true,
            defaultValue: null,
        },

        // Code expiration
        student_activation_expires_at: {
            type: DataTypes.DATE,
            allowNull: true,
            defaultValue: null,
        },

        // Number of failed code attempts
        student_activation_attempts: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
        },

        // Reset-required flag
        student_password_reset_required: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false,
        },
    },
    {
        tableName: "users",
        timestamps: true,
        createdAt: "created_at",
        updatedAt: "updated_at",
    }
);

module.exports = User;
