
const CollegeProfile = require("../../models/website/collegeProfileModel");
const fs = require("fs/promises");
const path = require("path");

// ============================================
// CONFIGURATION
// ============================================

const editableFields = [
    "college_name",
    "college_name_telugu",
    "affiliation",
    "accreditation",
    "recognition",
    "identification",
    "address",
    "is_active",
];

// These fields can contain either an image or a video path.
const mediaFields = [
    "college_logo",
    "university_logo",
    "bannerimg1",
    "bannerimg2",
    "bannerimg3",
    "bannerimg4",
    "bannerimg5",
    "bannerimg6",
    "bannerimg7",
];

const fieldLimits = {
    college_name: 255,
    college_name_telugu: 500,
    affiliation: 1000,
    accreditation: 1000,
    recognition: 1000,
    identification: 1000,
    address: 500,
};

const uploadDirectory = path.resolve(
    __dirname,
    "../../../uploads/college"
);

// ============================================
// MEDIA HELPERS
// ============================================

// Store relative image/video path in database
const getUploadedPath = (file) => {
    return `/uploads/college/${file.filename}`;
};

// Convert relative media path into full URL
const getMediaUrl = (req, mediaPath) => {
    if (!mediaPath) {
        return null;
    }

    if (
        mediaPath.startsWith("http://") ||
        mediaPath.startsWith("https://")
    ) {
        return mediaPath;
    }

    const baseUrl = `${req.protocol}://${req.get("host")}`;

    return `${baseUrl}${mediaPath.startsWith("/") ? "" : "/"}${mediaPath}`;
};

// Format college response with full media URLs
const formatCollegeResponse = (req, college) => {
    const data = college.toJSON();

    mediaFields.forEach((field) => {
        data[field] = getMediaUrl(req, data[field]);
    });

    return data;
};

// ============================================
// DELETE OLD MEDIA FILE
// ============================================

const deleteOldMedia = async (mediaPath) => {
    if (
        !mediaPath ||
        typeof mediaPath !== "string" ||
        !mediaPath.startsWith("/uploads/college/")
    ) {
        return;
    }

    const filename = path.basename(mediaPath);

    if (!filename || filename !== mediaPath.split("/").pop()) {
        return;
    }

    const fullPath = path.join(uploadDirectory, filename);

    try {
        await fs.unlink(fullPath);
    } catch (error) {
        if (error.code !== "ENOENT") {
            console.error("Old college media cleanup failed:", error);
        }
    }
};

// ============================================
// CLEANUP NEWLY UPLOADED FILES
// ============================================

const cleanupUploadedFiles = async (files) => {
    for (const file of files) {
        try {
            await fs.unlink(file.path);
        } catch (error) {
            if (error.code !== "ENOENT") {
                console.error("Uploaded media cleanup failed:", error);
            }
        }
    }
};

// ============================================
// GET ACTIVE COLLEGE PROFILE
// GET /api/college-profile
// ============================================

exports.getCollegeProfile = async (req, res) => {
    try {
        const college = await CollegeProfile.findOne({
            where: {
                is_active: true,
            },
            order: [["id", "ASC"]],
        });

        if (!college) {
            return res.status(404).json({
                success: false,
                message: "College profile not found.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "College profile fetched successfully.",
            data: formatCollegeResponse(req, college),
        });
    } catch (error) {
        console.error("Get college profile error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch college profile.",
        });
    }
};

// ============================================
// GET COLLEGE PROFILE BY ID
// GET /api/college-profile/:id
// ============================================

exports.getCollegeProfileById = async (req, res) => {
    try {
        const college = await CollegeProfile.findByPk(req.params.id);

        if (!college) {
            return res.status(404).json({
                success: false,
                message: "College profile not found.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "College profile fetched successfully.",
            data: formatCollegeResponse(req, college),
        });
    } catch (error) {
        console.error("Get college profile by ID error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch college profile.",
        });
    }
};

// ============================================
// UPDATE COLLEGE PROFILE
// PUT /api/college-profile/:id
// Content-Type: multipart/form-data
// ============================================

exports.updateCollegeProfile = async (req, res) => {
    const uploadedFiles = Object.values(req.files || {}).flat();

    const oldMedia = [];

    try {
        const college = await CollegeProfile.findByPk(req.params.id);

        if (!college) {
            await cleanupUploadedFiles(uploadedFiles);

            return res.status(404).json({
                success: false,
                message: "College profile not found.",
            });
        }

        const updateData = {};

        // ----------------------------------------
        // 1. TEXT FIELD UPDATES
        // ----------------------------------------

        for (const field of editableFields) {
            if (req.body[field] !== undefined) {
                updateData[field] = req.body[field];
            }
        }

        // ----------------------------------------
        // 2. VALIDATE COLLEGE NAME
        // ----------------------------------------

        const collegeName = String(
            updateData.college_name ?? college.college_name ?? ""
        ).trim();

        if (!collegeName || collegeName.length < 3) {
            await cleanupUploadedFiles(uploadedFiles);

            return res.status(400).json({
                success: false,
                message: "College name must contain at least 3 characters.",
            });
        }

        updateData.college_name = collegeName;

        // ----------------------------------------
        // 3. VALIDATE TEXT LENGTHS
        // ----------------------------------------

        for (const [field, limit] of Object.entries(fieldLimits)) {
            if (
                updateData[field] !== undefined &&
                String(updateData[field]).length > limit
            ) {
                await cleanupUploadedFiles(uploadedFiles);

                return res.status(400).json({
                    success: false,
                    message: `${field} cannot exceed ${limit} characters.`,
                });
            }
        }

        // ----------------------------------------
        // 4. PARSE ACTIVE STATUS
        // ----------------------------------------

        if (updateData.is_active !== undefined) {
            const activeValue = String(
                updateData.is_active
            ).toLowerCase();

            if (!["true", "false", "1", "0"].includes(activeValue)) {
                await cleanupUploadedFiles(uploadedFiles);

                return res.status(400).json({
                    success: false,
                    message: "Invalid college status.",
                });
            }

            updateData.is_active =
                activeValue === "true" || activeValue === "1";
        }

        // ----------------------------------------
        // 5. IMAGE / VIDEO UPLOAD HANDLING
        // ----------------------------------------

        for (const field of mediaFields) {
            const uploadedFile = req.files?.[field]?.[0];

            if (uploadedFile) {
                if (college[field]) {
                    oldMedia.push(college[field]);
                }

                // Same database column stores image or video path
                updateData[field] = getUploadedPath(uploadedFile);
            }
        }

        // ----------------------------------------
        // 6. REQUIRED LOGO VALIDATION
        // ----------------------------------------

        for (const field of [
            "college_logo",
            "university_logo",
        ]) {
            const finalValue = updateData[field] ?? college[field];

            if (!finalValue) {
                await cleanupUploadedFiles(uploadedFiles);

                return res.status(400).json({
                    success: false,
                    message: `${field} is required.`,
                });
            }
        }

        // ----------------------------------------
        // 7. UPDATE DATABASE
        // ----------------------------------------

        await college.update(updateData);

        // ----------------------------------------
        // 8. DELETE REPLACED OLD MEDIA
        // ----------------------------------------

        for (const oldPath of oldMedia) {
            await deleteOldMedia(oldPath);
        }

        // ----------------------------------------
        // 9. FETCH UPDATED PROFILE
        // ----------------------------------------

        const updatedCollege = await CollegeProfile.findByPk(
            req.params.id
        );

        return res.status(200).json({
            success: true,
            message: "College profile updated successfully.",
            data: formatCollegeResponse(req, updatedCollege),
        });
    } catch (error) {
        console.error("Update college profile error:", error);

        await cleanupUploadedFiles(uploadedFiles);

        return res.status(500).json({
            success: false,
            message: "Unable to update college profile.",
            error:
                process.env.NODE_ENV === "development"
                    ? error.message
                    : undefined,
        });
    }
};
