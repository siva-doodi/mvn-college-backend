
const { DataTypes } = require("sequelize");
const sequelize = require("../../config/database");

const AcademicRegulation = sequelize.define(
  "AcademicRegulation",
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

    regulation_code: {
      type: DataTypes.STRING(50),
      allowNull: false,
    },

    regulation_name: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },

    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },

    effective_from: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },

    is_active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },

    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },

    updated_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "academic_regulations",
    timestamps: false,
  }
);

module.exports = AcademicRegulation;
