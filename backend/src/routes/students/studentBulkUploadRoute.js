
const express = require("express");
const multer = require("multer");

const {
  bulkRegisterStudents,
  downloadStudentTemplate,
} = require("../../controllers/students/studentBulkUploadController");

const {
  verifyToken,
  allowRoles,
} = require("../../middleware/authMiddleware");

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (req, file, callback) => {
    const allowedExtensions = /\.(xlsx|xls|csv)$/i;

    if (!allowedExtensions.test(file.originalname)) {
      return callback(
        new Error(
          "Only Excel (.xlsx, .xls) and CSV files are allowed"
        )
      );
    }

    callback(null, true);
  },
});

// GET /api/students/download-template
router.get(
  "/download-template",
  verifyToken,
  allowRoles("admin"),
  downloadStudentTemplate
);

// POST /api/students/bulk-upload
router.post(
  "/bulk-upload",
  verifyToken,
  allowRoles("admin"),
  upload.single("file"),
  bulkRegisterStudents
);

module.exports = router;
