const { Sequelize } = require("sequelize");

const sequelize = new Sequelize(
    process.env.DB_NAME,
    process.env.DB_USER,
    process.env.DB_PASSWORD,
    {
        host: process.env.DB_HOST,
        dialect: "mysql",
        logging: false,
        timezone: "+05:30",
        define: {
            timestamps: true,
            underscored: true
        }
    }
);

module.exports = sequelize;