const Principal = require("../../models/website/principalModel");

const fs = require("fs");
const path = require("path");

const uploadDirectory = path.join(
    __dirname,
    "../../../uploads/website/content-section"
);

const editableFields = [
    "section_label",
    "title",
    "designation",
    "qualification",
    "image_title",
    "image_subtitle",
    "desc1",
    "desc2",
    "desc3",
    "organization",
    "status",
    "display_order",
];

const BACKEND_URL = (
    process.env.BACKEND_URL || "http://localhost:5000"
).replace(/\/$/, "");

// Convert relative image path into an absolute URL
const getImageUrl = (image) => {
    if (!image) return null;

    if (/^https?:\/\//i.test(image)) {
        return image;
    }

    return `${BACKEND_URL}${image.startsWith("/") ? "" : "/"}${image}`;
};

// Delete image only from shared content-section folder
const deleteImage = (imagePath) => {
    if (!imagePath) return;

    const fileName = path.basename(
        imagePath.split("?")[0]
    );

    const filePath = path.join(uploadDirectory, fileName);

    if (
        path.dirname(filePath) === uploadDirectory &&
        fs.existsSync(filePath)
    ) {
        fs.unlinkSync(filePath);
    }
};
// Remove newly uploaded file if request fails
const removeUploadedFile = (req) => {
    if (!req.file) return;

    const filePath = path.join(uploadDirectory, req.file.filename);

    if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
    }
};

// Parse status values
const parseStatus = (value) => {
    if (value === true || value === 1 || value === "1" || value === "true") {
        return true;
    }

    if (value === false || value === 0 || value === "0" || value === "false") {
        return false;
    }

    return value;
};

// GET Principal content
const getPrincipal = async (req, res) => {
    try {
        const principal = await Principal.findOne({
            order: [["id", "ASC"]],
        });

        if (!principal) {
            return res.status(200).json({
                success: true,
                message: "Principal content not found",
                data: null,
            });
        }

        const data = principal.toJSON();

        // Return absolute image URL
        data.image = getImageUrl(data.image);

        return res.status(200).json({
            success: true,
            message: "Principal content fetched successfully",
            data,
        });
    } catch (error) {
        console.error("Get Principal Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch Principal content",
            error: error.message,
        });
    }
};

// CREATE / UPDATE Principal content
const updatePrincipal = async (req, res) => {
    let uploadedImagePath = null;

    try {
        let principal = await Principal.findOne({
            order: [["id", "ASC"]],
        });

        const oldImage = principal?.image || null;

        const updateData = {};

        // Collect editable fields
        editableFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                updateData[field] = req.body[field];
            }
        });

        // Validate required title
        const title =
            updateData.title !== undefined
                ? String(updateData.title).trim()
                : String(principal?.title || "").trim();

        if (!title) {
            removeUploadedFile(req);

            return res.status(400).json({
                success: false,
                message: "Principal title is required",
            });
        }

        updateData.title = title;

        // Parse status
        if (updateData.status !== undefined) {
            updateData.status = parseStatus(updateData.status);
        }

        // Parse display order
        if (updateData.display_order !== undefined) {
            updateData.display_order = Number(updateData.display_order);

            if (!Number.isInteger(updateData.display_order)) {
                removeUploadedFile(req);

                return res.status(400).json({
                    success: false,
                    message: "Display order must be a valid integer",
                });
            }
        }

        // Handle uploaded image
        if (req.file) {
           uploadedImagePath = `${BACKEND_URL}/uploads/website/content-section/${req.file.filename}`;
            updateData.image = uploadedImagePath;
        }

        // Create first record if it does not exist
        if (!principal) {
            principal = await Principal.create(updateData);
        } else {
            await principal.update(updateData);
        }

        // Delete old image only after successful database update
        if (
            req.file &&
            oldImage &&
            oldImage !== uploadedImagePath
        ) {
            deleteImage(oldImage);
        }

        const data = principal.toJSON();

        // Return absolute image URL
        data.image = getImageUrl(data.image);

        return res.status(200).json({
            success: true,
            message: "Principal content saved successfully",
            data,
        });
    } catch (error) {
        console.error("Update Principal Error:", error);

        // Remove newly uploaded image if database operation fails
        if (req.file && uploadedImagePath) {
            removeUploadedFile(req);
        }

        return res.status(500).json({
            success: false,
            message: "Failed to save Principal content",
            error: error.message,
        });
    }
};

module.exports = {
    getPrincipal,
    updatePrincipal,
};