
const { DataTypes } = require("sequelize");

const database = require("../../config/database");
const sequelize = database.sequelize || database;

const ALLOWED_TABLES = [
    "why_choose_use",
    "news_and_events",
    "life_at_mvn",
    "facilities",
    "courses",
    "alumni",
    "achievements",
];

const models = {};

const getWebsiteCardsModel = (tableName) => {
    if (!ALLOWED_TABLES.includes(tableName)) {
        throw new Error("Invalid website cards table");
    }

    if (models[tableName]) {
        return models[tableName];
    }

    const WebsiteCards = sequelize.define(
        `WebsiteCards_${tableName}`,
        {
            id: {
                type: DataTypes.INTEGER,
                primaryKey: true,
                autoIncrement: true,
            },
            title: {
                type: DataTypes.STRING(255),
                allowNull: false,
            },
            subtitle: {
                type: DataTypes.STRING(255),
                allowNull: true,
            },
            text: {
                type: DataTypes.TEXT,
                allowNull: true,
            },
            slug: {
                type: DataTypes.STRING(255),
                allowNull: false,
            },
            desc1: {
                type: DataTypes.TEXT("long"),
                allowNull: true,
            },
            desc2: {
                type: DataTypes.TEXT("long"),
                allowNull: true,
            },
            desc3: {
                type: DataTypes.TEXT("long"),
                allowNull: true,
            },
            img1: {
                type: DataTypes.TEXT,
                allowNull: true,
            },
            status: {
                type: DataTypes.BOOLEAN,
                allowNull: true,
                defaultValue: true,
            },
        },
        {
            tableName,
            freezeTableName: true,
            timestamps: true,
            createdAt: "created_at",
            updatedAt: "updated_at",
        }
    );

    models[tableName] = WebsiteCards;

    return WebsiteCards;
};

module.exports = {
    getWebsiteCardsModel,
    ALLOWED_TABLES,
};
