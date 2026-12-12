const { DataTypes } = require("sequelize");
const sequelize = require("../../config/database");

const ResultUploadBatch = sequelize.define(
    "ResultUploadBatch",
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },

        college_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        program_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        semester_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        academic_session_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        uploaded_by_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        file_name: {
            type: DataTypes.STRING(255),
            allowNull: true,
        },

        file_url: {
            type: DataTypes.STRING(500),
            allowNull: true,
        },

        total_records: {
            type: DataTypes.INTEGER,
            allowNull: true,
            defaultValue: 0,
        },

        successful_records: {
            type: DataTypes.INTEGER,
            allowNull: true,
            defaultValue: 0,
        },

        failed_records: {
            type: DataTypes.INTEGER,
            allowNull: true,
            defaultValue: 0,
        },

        status: {
            type: DataTypes.STRING(30),
            allowNull: true,
            defaultValue: "PROCESSING",
        },

        error_details: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
    },
    {
        tableName: "result_upload_batches",
        timestamps: true,
        createdAt: "created_at",
        updatedAt: "updated_at",
    }
);

module.exports = ResultUploadBatch;