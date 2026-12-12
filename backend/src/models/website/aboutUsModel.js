
const { DataTypes } = require("sequelize");
const database = require("../../config/database");

const sequelize = database.sequelize || database;

if (!sequelize || typeof sequelize.define !== "function") {
    throw new Error(
        "Invalid Sequelize instance. Check the export in src/config/db.js"
    );
}

const AboutUs = sequelize.define(
    "AboutUs",
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },

        section_label: {
            type: DataTypes.STRING(255),
            allowNull: true,
        },

        title: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },

        subtitle: {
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

        image_location: {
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

        stat1_value: {
            type: DataTypes.STRING(50),
            allowNull: true,
        },

        stat1_label: {
            type: DataTypes.STRING(255),
            allowNull: true,
        },

        stat2_value: {
            type: DataTypes.STRING(50),
            allowNull: true,
        },

        stat2_label: {
            type: DataTypes.STRING(255),
            allowNull: true,
        },

        stat3_value: {
            type: DataTypes.STRING(50),
            allowNull: true,
        },

        stat3_label: {
            type: DataTypes.STRING(255),
            allowNull: true,
        },

        status: {
            type: DataTypes.TINYINT,
            allowNull: false,
            defaultValue: 1,
        },
    },
    {
        tableName: "about_college",
        timestamps: true,
        createdAt: "created_at",
        updatedAt: "updated_at",
        freezeTableName: true,
    }
);

module.exports = AboutUs;
