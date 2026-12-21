const { DataTypes } = require("sequelize");
const sequelize = require("../../config/database");

const AcademicSetup = sequelize.define(
  "AcademicSetup",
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
    exam_name: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    exam_code: {
      type: DataTypes.STRING(50),
      allowNull: false,
    },
    display_order: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    tableName: "exam_types",
    timestamps: false,
  }
);

module.exports = AcademicSetup;