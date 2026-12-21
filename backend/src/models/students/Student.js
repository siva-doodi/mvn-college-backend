
const { DataTypes } = require("sequelize");
const sequelize = require("../../config/database");

const Student = sequelize.define(
    "Student",
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },

        user_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            unique: true,
        },

        first_name: {
            type: DataTypes.STRING(100),
            allowNull: true,
        },

        last_name: {
            type: DataTypes.STRING(100),
            allowNull: true,
        },

        college_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        department_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        program_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        academic_session_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        section_id: {
            type: DataTypes.INTEGER,
            allowNull: true,
        },

        regulation_id: {
            type: DataTypes.INTEGER,
            allowNull: true,
        },

        roll_number: {
            type: DataTypes.STRING(50),
            allowNull: false,
        },

        registration_number: {
            type: DataTypes.STRING(100),
            allowNull: false,
            unique: true,
        },

        date_of_birth: {
            type: DataTypes.DATEONLY,
            allowNull: true,
        },

        gender: {
            type: DataTypes.STRING(20),
            allowNull: true,
        },

        phone: {
            type: DataTypes.STRING(20),
            allowNull: true,
        },

        father_name: {
            type: DataTypes.STRING(150),
            allowNull: true,
        },

        mother_name: {
            type: DataTypes.STRING(150),
            allowNull: true,
        },

        guardian_phone: {
            type: DataTypes.STRING(20),
            allowNull: true,
        },

        emergency_contact: {
            type: DataTypes.STRING(20),
            allowNull: true,
        },

        address: {
            type: DataTypes.TEXT,
            allowNull: true,
        },

        admission_date: {
            type: DataTypes.DATEONLY,
            allowNull: false,
        },

        current_year: {
            type: DataTypes.INTEGER,
            allowNull: true,
            defaultValue: 1,
        },

        current_semester: {
            type: DataTypes.INTEGER,
            allowNull: true,
            defaultValue: 1,
        },

        is_active: {
            type: DataTypes.BOOLEAN,
            allowNull: true,
            defaultValue: true,
        },
        apaar_id: {
            type: DataTypes.STRING(50),
            allowNull: true,
            unique: true,
        },
        status: {
            type: DataTypes.ENUM("ACTIVE", "INACTIVE"),
            allowNull: true,
            defaultValue: "ACTIVE",
        },
    },
    {
        tableName: "students",

        timestamps: true,

        createdAt: "created_at",

        updatedAt: "updated_at",
    }
);

module.exports = Student;
