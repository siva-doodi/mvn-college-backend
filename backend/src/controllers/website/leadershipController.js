
const Leadership = require("../../models/website/leadershipModel");

const fs = require("fs");
const path = require("path");

const BACKEND_URL = (
    process.env.BACKEND_URL || "http://localhost:5000"
).replace(/\/$/, "");

const uploadDirectory = path.join(
    __dirname,
    "../../../uploads/website/content-section"
);

const editableFields = [
    "section_label",
    "title",
    "person_name",
    "designation",
    "organization",
    "desc1",
    "desc2",
    "desc3",
    "status",
    "display_order",
];

const getStatus = (value) => {
    if (value === true || value === 1 || value === "1" || value === "true") {
        return 1;
    }
    return 0;
};

const deleteImage = (imagePath) => {
    if (!imagePath) return;

    try {
        const fileName = path.basename(
            String(imagePath).split("?")[0]
        );

        const filePath = path.resolve(uploadDirectory, fileName);
        const resolvedDirectory = path.resolve(uploadDirectory);

        if (
            path.dirname(filePath) === resolvedDirectory &&
            fs.existsSync(filePath)
        ) {
            fs.unlinkSync(filePath);
        }
    } catch (error) {
        console.error("Leadership image delete error:", error);
    }
};

const removeUploadedFile = (req) => {
    if (req.file?.path && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
    }
};

// GET all leadership records
exports.getLeadership = async (req, res) => {
    try {
        const records = await Leadership.findAll({
            order: [
                ["display_order", "ASC"],
                ["id", "ASC"],
            ],
        });

        const data = records.map((record) => {
            const item = record.toJSON();

            if (item.profile_image && !/^https?:\/\//i.test(item.profile_image)) {
                item.profile_image = `${BACKEND_URL}${
                    item.profile_image.startsWith("/") ? "" : "/"
                }${item.profile_image}`;
            }

            return item;
        });

        return res.status(200).json({
            success: true,
            message: "Leadership records fetched successfully",
            data,
        });
    } catch (error) {
        console.error("Get Leadership Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch leadership records",
        });
    }
};

// CREATE or UPDATE leadership record
exports.saveLeadership = async (req, res) => {
    let uploadedImagePath = null;

    try {
        const id = req.body.id;

        const updateData = {};

        editableFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                updateData[field] = req.body[field];
            }
        });

        if (updateData.status !== undefined) {
            updateData.status = getStatus(updateData.status);
        }

        if (updateData.display_order !== undefined) {
            const order = Number(updateData.display_order);

            if (!Number.isInteger(order) || order < 0) {
                removeUploadedFile(req);

                return res.status(400).json({
                    success: false,
                    message: "Display order must be a valid non-negative number",
                });
            }

            updateData.display_order = order;
        }

        if (!id && (!updateData.title || !updateData.title.trim())) {
            removeUploadedFile(req);

            return res.status(400).json({
                success: false,
                message: "Title is required",
            });
        }

        if (!id && (!updateData.person_name || !updateData.person_name.trim())) {
            removeUploadedFile(req);

            return res.status(400).json({
                success: false,
                message: "Person name is required",
            });
        }

        if (req.file) {
            uploadedImagePath = `${BACKEND_URL}/uploads/website/content-section/${req.file.filename}`;
            updateData.profile_image = uploadedImagePath;
        }

        let record;
        let oldImage = null;

        if (id) {
            record = await Leadership.findByPk(id);

            if (!record) {
                removeUploadedFile(req);

                return res.status(404).json({
                    success: false,
                    message: "Leadership record not found",
                });
            }

            oldImage = record.profile_image;

            await record.update(updateData);
        } else {
            record = await Leadership.create({
                section_label: "OUR LEADERSHIP",
                status: 1,
                display_order: 0,
                ...updateData,
            });
        }

        if (req.file && oldImage) {
            deleteImage(oldImage);
        }

        const data = record.toJSON();

        return res.status(id ? 200 : 201).json({
            success: true,
            message: id
                ? "Leadership record updated successfully"
                : "Leadership record created successfully",
            data,
        });
    } catch (error) {
        console.error("Save Leadership Error:", error);

        removeUploadedFile(req);

        return res.status(500).json({
            success: false,
            message: "Unable to save leadership record",
        });
    }
};

// DELETE leadership record
exports.deleteLeadership = async (req, res) => {
    try {
        const { id } = req.params;

        const record = await Leadership.findByPk(id);

        if (!record) {
            return res.status(404).json({
                success: false,
                message: "Leadership record not found",
            });
        }

        const oldImage = record.profile_image;

        await record.destroy();

        if (oldImage) {
            deleteImage(oldImage);
        }

        return res.status(200).json({
            success: true,
            message: "Leadership record deleted successfully",
        });
    } catch (error) {
        console.error("Delete Leadership Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to delete leadership record",
        });
    }
};
