const express = require("express");
const router = express.Router();

const {
  verifyToken,
  allowRoles,
} = require("../../middleware/authMiddleware");

const {
  getStudents,
} = require("../../controllers/students/studentController");

router.get(
  "/",
  verifyToken,
  allowRoles("admin"),
  getStudents
);

module.exports = router;