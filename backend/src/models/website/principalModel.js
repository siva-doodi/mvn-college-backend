const { DataTypes } = require("sequelize");

const database = require("../../config/database");
const sequelize = database.sequelize || database;

const Principal = sequelize.define(
    "Principal",
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        section_label: {
            type: DataTypes.STRING(255),
            allowNull: true,
            defaultValue: "OUR PRINCIPAL",
        },
        title: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },
        designation: {
            type: DataTypes.STRING(255),
            allowNull: true,
        },
        qualification: {
            type: DataTypes.STRING(255),
            allowNull: true,
        },
        image: {
            type: DataTypes.STRING(500),
            allowNull: true,
        },
        image_title: {
            type: DataTypes.STRING(255),
            allowNull: true,
        },
        image_subtitle: {
            type: DataTypes.STRING(255),
            allowNull: true,
        },
        desc1: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        desc2: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        desc3: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        organization: {
            type: DataTypes.STRING(255),
            allowNull: true,
        },
        status: {
            type: DataTypes.BOOLEAN,
            allowNull: true,
            defaultValue: true,
        },
        display_order: {
            type: DataTypes.INTEGER,
            allowNull: true,
            defaultValue: 0,
        },
    },
    {
        tableName: "principal",
        freezeTableName: true,
        timestamps: true,
        createdAt: "created_at",
        updatedAt: "updated_at",
    }
);

module.exports = Principal;