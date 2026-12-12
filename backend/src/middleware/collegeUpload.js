
const multer = require("multer");
const fs = require("fs");
const path = require("path");

// ============================================
// UPLOAD DIRECTORY
// ============================================

const uploadDirectory = path.resolve(
    __dirname,
    "../../uploads/college"
);

if (!fs.existsSync(uploadDirectory)) {
    fs.mkdirSync(uploadDirectory, { recursive: true });
}

// ============================================
// ALLOWED FORMATS
// ============================================

const imageTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
];

const videoTypes = [
    "video/mp4",
    "video/webm",
    "video/ogg",
    "video/quicktime",
    "video/x-m4v",
];

// ============================================
// UPLOAD FIELD NAMES
// ============================================

const logoFields = [
    "college_logo",
    "university_logo",
];

const bannerFields = [
    "bannerimg1",
    "bannerimg2",
    "bannerimg3",
    "bannerimg4",
    "bannerimg5",
    "bannerimg6",
    "bannerimg7",
];

const allowedFields = [
    ...logoFields,
    ...bannerFields,
];

// ============================================
// STORAGE
// ============================================

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDirectory);
    },

    filename: (req, file, cb) => {
        const extension = path
            .extname(file.originalname)
            .toLowerCase();

        const safeName = file.fieldname.replace(
            /[^a-zA-Z0-9_-]/g,
            ""
        );

        const uniqueName =
            `${safeName}-${Date.now()}-${Math.round(
                Math.random() * 1e9
            )}${extension}`;

        cb(null, uniqueName);
    },
});

// ============================================
// FILE FILTER
// ============================================

const fileFilter = (req, file, cb) => {
    // Check field name
    if (!allowedFields.includes(file.fieldname)) {
        return cb(
            new Error(`Invalid upload field: ${file.fieldname}`)
        );
    }

    // College and university logos: images only
    if (logoFields.includes(file.fieldname)) {
        if (!imageTypes.includes(file.mimetype)) {
            return cb(
                new Error(
                    "College and university logos must be JPG, PNG, WEBP or GIF images."
                )
            );
        }

        return cb(null, true);
    }

    // Website banners: images and videos
    if (bannerFields.includes(file.fieldname)) {
        const isImage = imageTypes.includes(file.mimetype);
        const isVideo = videoTypes.includes(file.mimetype);

        if (!isImage && !isVideo) {
            return cb(
                new Error(
                    "Banner files must be JPG, PNG, WEBP, GIF, MP4, WEBM, OGG or MOV."
                )
            );
        }

        return cb(null, true);
    }

    return cb(new Error("Unsupported file format."));
};

// ============================================
// MULTER CONFIGURATION
// ============================================

const upload = multer({
    storage,
    fileFilter,

    limits: {
        // Maximum size per file: 50 MB
        fileSize: 50 * 1024 * 1024,

        // 2 logos + 7 banners
        files: 9,
    },
});

// ============================================
// MULTIPLE FILE UPLOAD
// ============================================

const collegeImageFields = upload.fields([
    { name: "college_logo", maxCount: 1 },
    { name: "university_logo", maxCount: 1 },

    { name: "bannerimg1", maxCount: 1 },
    { name: "bannerimg2", maxCount: 1 },
    { name: "bannerimg3", maxCount: 1 },
    { name: "bannerimg4", maxCount: 1 },
    { name: "bannerimg5", maxCount: 1 },
    { name: "bannerimg6", maxCount: 1 },
    { name: "bannerimg7", maxCount: 1 },
]);

module.exports = collegeImageFields;
