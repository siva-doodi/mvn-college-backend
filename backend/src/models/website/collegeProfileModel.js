
const { DataTypes } = require("sequelize");
const sequelize = require("../../config/database");

const CollegeProfile = sequelize.define(
    "CollegeProfile",
    {
        id: {
            type: DataTypes.BIGINT.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
        },
        college_name: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },
        college_name_telugu: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        college_logo: {
            type: DataTypes.STRING(500),
            allowNull: true,
        },
        university_logo: {
            type: DataTypes.STRING(500),
            allowNull: true,
        },
        affiliation: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        accreditation: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        recognition: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        identification: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        address: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            defaultValue: true,
        },
        bannerimg1: {
            type: DataTypes.STRING(500),
            allowNull: true,
        },
        bannerimg2: {
            type: DataTypes.STRING(500),
            allowNull: true,
        },
        bannerimg3: {
            type: DataTypes.STRING(500),
            allowNull: true,
        },
        bannerimg4: {
            type: DataTypes.STRING(500),
            allowNull: true,
        },
        bannerimg5: {
            type: DataTypes.STRING(500),
            allowNull: true,
        },
        bannerimg6: {
            type: DataTypes.STRING(500),
            allowNull: true,
        },
        bannerimg7: {
            type: DataTypes.STRING(500),
            allowNull: true,
        },
    },
    {
        tableName: "college_profile",
        timestamps: true,
        createdAt: "created_at",
        updatedAt: "updated_at",
        freezeTableName: true,
    }
);

module.exports = CollegeProfile;
