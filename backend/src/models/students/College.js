const { DataTypes } = require("sequelize");
const sequelize = require("../../config/database");

const College = sequelize.define(
    "College",
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },

        name: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },

        college_code: {
            type: DataTypes.STRING(50),
            allowNull: false,
            unique: true,
        },

        university_name: {
            type: DataTypes.STRING(255),
            allowNull: true,
        },

        address: {
            type: DataTypes.TEXT,
            allowNull: true,
        },

        city: {
            type: DataTypes.STRING(100),
            allowNull: true,
        },

        state: {
            type: DataTypes.STRING(100),
            allowNull: true,
        },

        email: {
            type: DataTypes.STRING(255),
            allowNull: true,
        },

        phone: {
            type: DataTypes.STRING(20),
            allowNull: true,
        },

        is_active: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
        },
    },
    {
        tableName: "colleges",
        timestamps: true,
        createdAt: "created_at",
        updatedAt: "updated_at",
    }
);

module.exports = College;