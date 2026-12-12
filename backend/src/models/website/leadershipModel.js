
const { DataTypes } = require("sequelize");

const database = require("../../config/database");
const sequelize = database.sequelize || database;

const Leadership = sequelize.define(
    "Leadership",
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        section_label: {
            type: DataTypes.STRING(255),
            allowNull: true,
            defaultValue: "OUR LEADERSHIP",
        },
        title: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },
        person_name: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },
        designation: {
            type: DataTypes.STRING(255),
            allowNull: true,
        },
        organization: {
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
        profile_image: {
            type: DataTypes.STRING(500),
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
        tableName: "leadership",
        freezeTableName: true,
        timestamps: true,
        createdAt: "created_at",
        updatedAt: "updated_at",
    }
);

module.exports = Leadership;
