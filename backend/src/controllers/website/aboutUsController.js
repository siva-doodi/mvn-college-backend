
const AboutUs = require("../../models/website/aboutUsModel");

const fs = require("fs");
const path = require("path");

const uploadDirectory = path.join(
    __dirname,
    "../../../uploads/website/content-section"
);

const editableFields = [
    "section_label",
    "title",
    "subtitle",
    "image_title",
    "image_location",
    "desc1",
    "desc2",
    "desc3",
    "stat1_value",
    "stat1_label",
    "stat2_value",
    "stat2_label",
    "stat3_value",
    "stat3_label",
    "status",
];

// Delete only files inside the shared content-section upload folder.
const deleteImage = async (imagePath) => {
    if (!imagePath) return;

    const filename = path.basename(imagePath);
    const fullPath = path.join(uploadDirectory, filename);

    try {
        if (fs.existsSync(fullPath)) {
            await fs.promises.unlink(fullPath);
        }
    } catch (error) {
        console.error("Old About Us image deletion failed:", error.message);
    }
};

// Remove a newly uploaded file if the request fails.
const removeUploadedFile = async (req) => {
    if (!req.file?.path) return;

    try {
        if (fs.existsSync(req.file.path)) {
            await fs.promises.unlink(req.file.path);
        }
    } catch (error) {
        console.error("Uploaded image cleanup failed:", error.message);
    }
};

const parseStatus = (value) => {
    if (value === undefined || value === null || value === "") {
        return 1;
    }

    return ["1", "true", "yes"].includes(
        String(value).toLowerCase()
    ) ? 1 : 0;
};

// GET About Us content
const getAboutUs = async (req, res) => {
    try {
        const aboutUs = await AboutUs.findOne({
            order: [["id", "ASC"]],
        });

        if (!aboutUs) {
            return res.status(200).json({
                success: true,
                message: "About Us content not found",
                data: null,
            });
        }

        return res.status(200).json({
            success: true,
            message: "About Us content fetched successfully",
            data: aboutUs,
        });
    } catch (error) {
        console.error("Get About Us Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch About Us content",
            error: error.message,
        });
    }
};

// CREATE or UPDATE About Us content
const updateAboutUs = async (req, res) => {
    let oldImage = null;

    try {
        const existingAboutUs = await AboutUs.findOne({
            order: [["id", "ASC"]],
        });

        const payload = {};

        // Only accept the allowed fields.
        editableFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                payload[field] = req.body[field];
            }
        });

        if (payload.status !== undefined) {
            payload.status = parseStatus(payload.status);
        }

        const title = payload.title !== undefined
            ? payload.title
            : existingAboutUs?.title;

        if (!title || !String(title).trim()) {
            await removeUploadedFile(req);

            return res.status(400).json({
                success: false,
                message: "Title is required",
            });
        }

        if (payload.title !== undefined) {
            payload.title = String(payload.title).trim();
        }

        // Handle new image upload.
        if (req.file) {
            payload.image = `/uploads/website/content-section/${req.file.filename}`;
        }

        let savedAboutUs;

        if (existingAboutUs) {
            oldImage = req.file ? existingAboutUs.image : null;

            await existingAboutUs.update(payload);
            savedAboutUs = existingAboutUs;
        } else {
            savedAboutUs = await AboutUs.create({
                ...payload,
                status: payload.status ?? 1,
            });
        }

        // Delete previous image only after database update succeeds.
        if (oldImage) {
            await deleteImage(oldImage);
        }

        return res.status(200).json({
            success: true,
            message: existingAboutUs
                ? "About Us content updated successfully"
                : "About Us content created successfully",
            data: savedAboutUs,
        });
    } catch (error) {
        console.error("Update About Us Error:", error);

        await removeUploadedFile(req);

        return res.status(500).json({
            success: false,
            message: "Failed to save About Us content",
            error: error.message,
        });
    }
};

module.exports = {
    getAboutUs,
    updateAboutUs,
};
