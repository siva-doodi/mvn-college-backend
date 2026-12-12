const multer = require("multer");

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
    const allowedMimeTypes = [
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "application/vnd.ms-excel",
        "application/octet-stream",
    ];

    const isExcel =
        file.originalname.endsWith(".xlsx") ||
        file.originalname.endsWith(".xls");

    if (!isExcel) {
        return cb(new Error("Only Excel files are allowed"));
    }

    if (
        !allowedMimeTypes.includes(file.mimetype) &&
        !isExcel
    ) {
        return cb(new Error("Invalid Excel file"));
    }

    cb(null, true);
};

const uploadResultExcel = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024,
    },
});

module.exports = uploadResultExcel;