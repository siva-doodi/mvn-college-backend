const { DataTypes } = require("sequelize");
const database = require("../../config/database");

const sequelize = database.sequelize || database;

const OrganizationDetails = sequelize.define(
    "OrganizationDetails",
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },

        title: {
            type: DataTypes.STRING(255),
            allowNull: true,
        },

        designation: {
            type: DataTypes.STRING(150),
            allowNull: true,
        },

        organization_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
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

        img1: {
            type: DataTypes.STRING(500),
            allowNull: true,
        },
    },
    {
        tableName: "organization_sub",
        freezeTableName: true,
        timestamps: true,
        createdAt: "created_at",
        updatedAt: "updated_at",
    }
);

module.exports = OrganizationDetails;