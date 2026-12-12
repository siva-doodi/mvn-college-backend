
const fs = require("fs");
const path = require("path");
const { Op } = require("sequelize");
const {
    getWebsiteCardsModel,
    ALLOWED_TABLES,
} = require("../../models/website/websiteCardsModel");

const BACKEND_URL = (
    process.env.BACKEND_URL || "http://localhost:5000"
).replace(/\/$/, "");

const UPLOAD_DIRECTORY = path.join(
    __dirname,
    "../../../uploads/website/cards-section"
);

const editableFields = [
    "title",
    "subtitle",
    "text",
    "slug",
    "desc1",
    "desc2",
    "desc3",
    "status",
];

// Delete image from shared upload directory
const deleteImage = (imageUrl) => {
    if (!imageUrl) return;

    try {
        const filename = path.basename(
            String(imageUrl).split("?")[0]
        );

        if (!filename) return;

        const imagePath = path.join(
            UPLOAD_DIRECTORY,
            filename
        );

        if (fs.existsSync(imagePath)) {
            fs.unlinkSync(imagePath);
        }
    } catch (error) {
        console.error("Website cards image delete error:", error.message);
    }
};

// Format image URL
const getImageUrl = (image) => {
    if (!image) return null;

    if (/^https?:\/\//i.test(image)) {
        return image;
    }

    return `${BACKEND_URL}${image.startsWith("/") ? "" : "/"}${image}`;
};

// GET all records from selected table

const getWebsiteCards = async (req, res) => {
    try {
        const { tableName } = req.params;

        if (!ALLOWED_TABLES.includes(tableName)) {
            return res.status(400).json({
                success: false,
                message: "Invalid website cards table",
            });
        }

        // Search and filter parameters
        const search = String(req.query.search || "").trim();
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(
            100,
            Math.max(1, parseInt(req.query.limit, 10) || 10)
        );

        const offset = (page - 1) * limit;

        // Build WHERE conditions
        const where = {};

        if (search) {
            // Escape LIKE wildcard characters
            const safeSearch = search.replace(/[\\%_]/g, "\\$&");
            const searchValue = `%${safeSearch}%`;

            where[Op.or] = [
                { title: { [Op.like]: searchValue } },
                { subtitle: { [Op.like]: searchValue } },
                { text: { [Op.like]: searchValue } },
                { slug: { [Op.like]: searchValue } },
                { desc1: { [Op.like]: searchValue } },
                { desc2: { [Op.like]: searchValue } },
                { desc3: { [Op.like]: searchValue } },
            ];
        }

        // Optional status filter
        if (req.query.status !== undefined && req.query.status !== "") {
            const statusValue = String(req.query.status).toLowerCase();

            if (["1", "true", "published"].includes(statusValue)) {
                where.status = true;
            } else if (["0", "false", "draft"].includes(statusValue)) {
                where.status = false;
            } else {
                return res.status(400).json({
                    success: false,
                    message: "Invalid status. Use published, draft, 1, or 0.",
                });
            }
        }

        const WebsiteCards = getWebsiteCardsModel(tableName);

        const { count, rows } = await WebsiteCards.findAndCountAll({
            where,
            attributes: [
                "id",
                "title",
                "subtitle",
                "text",
                "slug",
                "desc1",
                "desc2",
                "desc3",
                "img1",
                "status",
                "created_at",
                "updated_at",
            ],
            order: [["id", "ASC"]],
            limit,
            offset,
            raw: true,
        });

        // Convert image paths to full URLs
        const data = rows.map((item) => ({
            ...item,
            img1: getImageUrl(item.img1),
        }));

        const totalPages = Math.ceil(count / limit);

        return res.status(200).json({
            success: true,
            message: "Website cards fetched successfully",
            data,
            pagination: {
                totalRecords: count,
                currentPage: page,
                limit,
                totalPages,
                hasNextPage: page < totalPages,
                hasPreviousPage: page > 1,
            },
        });
    } catch (error) {
        console.error("Get Website Cards Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch website cards",
            error: error.message,
        });
    }
};


// EDIT existing record
const updateWebsiteCards = async (req, res) => {
    let uploadedFile = req.file;

    try {
        const { tableName, id } = req.params;

        if (!ALLOWED_TABLES.includes(tableName)) {
            if (uploadedFile) {
                deleteImage(uploadedFile.filename);
            }

            return res.status(400).json({
                success: false,
                message: "Invalid website cards table",
            });
        }

        const WebsiteCards = getWebsiteCardsModel(tableName);

        const record = await WebsiteCards.findByPk(id);

        if (!record) {
            if (uploadedFile) {
                deleteImage(uploadedFile.filename);
            }

            return res.status(404).json({
                success: false,
                message: "Website cards record not found",
            });
        }

        const updateData = {};

        editableFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                updateData[field] = req.body[field];
            }
        });

        // Convert status to boolean
        if (updateData.status !== undefined) {
            updateData.status =
                updateData.status === true ||
                updateData.status === "true" ||
                updateData.status === "1" ||
                updateData.status === 1;
        }

        // Only img1 is supported
        if (uploadedFile) {
            const oldImage = record.img1;

            updateData.img1 =
                `${BACKEND_URL}/uploads/website/content-section/${uploadedFile.filename}`;

            if (oldImage) {
                deleteImage(oldImage);
            }
        }

        await record.update(updateData);

        const updatedRecord = await WebsiteCards.findByPk(id, {
            attributes: [
                "id",
                "title",
                "subtitle",
                "text",
                "slug",
                "desc1",
                "desc2",
                "desc3",
                "img1",
                "status",
                "created_at",
                "updated_at",
            ],
            raw: true,
        });

        return res.status(200).json({
            success: true,
            message: "Website cards updated successfully",
            data: {
                ...updatedRecord,
                img1: getImageUrl(updatedRecord.img1),
            },
        });
    } catch (error) {
        if (uploadedFile) {
            deleteImage(uploadedFile.filename);
        }

        console.error("Update website cards error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update website cards",
            error: error.message,
        });
    }
};

module.exports = {
    getWebsiteCards,
    updateWebsiteCards,
};
