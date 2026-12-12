
const bcrypt = require("bcrypt");
const registrationModel = require("../models/registrationModel");

const registerUser = async (req, res) => {
  try {
    let {
      register_number,
      name,
      email,
      password,
      role = "student",
      college_id,
      profile_image = null,
    } = req.body;

    // --------------------------------
    // REQUIRED FIELD VALIDATION
    // --------------------------------

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required",
      });
    }

    name = String(name).trim();
    email = String(email).trim().toLowerCase();
    password = String(password);

    register_number =
      register_number == null || String(register_number).trim() === ""
        ? null
        : String(register_number).trim();

    // --------------------------------
    // NAME VALIDATION
    // --------------------------------

    if (name.length < 2 || name.length > 150) {
      return res.status(400).json({
        success: false,
        message: "Name must be between 2 and 150 characters",
      });
    }

    // --------------------------------
    // EMAIL VALIDATION
    // --------------------------------

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (email.length > 150 || !emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address",
      });
    }

    // --------------------------------
    // PASSWORD VALIDATION
    // --------------------------------

    if (password.length < 8 || password.length > 72) {
      return res.status(400).json({
        success: false,
        message: "Password must be between 8 and 72 characters",
      });
    }

    // --------------------------------
    // ROLE VALIDATION
    // --------------------------------

    const allowedRoles = ["admin","student", "faculty"];

    role = String(role).trim().toLowerCase();

    if (!allowedRoles.includes(role)) {
      return res.status(403).json({
        success: false,
        message: "Invalid role. Admin registration is not allowed.",
      });
    }

    // --------------------------------
    // REGISTER NUMBER VALIDATION
    // --------------------------------

    if (register_number && register_number.length > 50) {
      return res.status(400).json({
        success: false,
        message: "Register number cannot exceed 50 characters",
      });
    }

    // --------------------------------
    // COLLEGE ID VALIDATION
    // --------------------------------

    if (
      college_id !== undefined &&
      college_id !== null &&
      college_id !== ""
    ) {
      college_id = Number(college_id);

      if (!Number.isSafeInteger(college_id) || college_id <= 0) {
        return res.status(400).json({
          success: false,
          message: "College ID must be a valid positive integer",
        });
      }
    } else {
      college_id = null;
    }

    // --------------------------------
    // PROFILE IMAGE VALIDATION
    // --------------------------------

    if (profile_image !== null) {
      if (
        typeof profile_image !== "string" ||
        profile_image.trim() === "" ||
        profile_image.length > 500
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid profile image path",
        });
      }

      profile_image = profile_image.trim();
    }

    // --------------------------------
    // CHECK DUPLICATE EMAIL
    // --------------------------------

    const existingEmail = await registrationModel.findByEmail(email);

    if (existingEmail) {
      return res.status(409).json({
        success: false,
        message: "Email address is already registered",
      });
    }

    // --------------------------------
    // CHECK DUPLICATE REGISTER NUMBER
    // --------------------------------

    if (register_number) {
      const existingRegisterNumber =
        await registrationModel.findByRegisterNumber(register_number);

      if (existingRegisterNumber) {
        return res.status(409).json({
          success: false,
          message: "Register number is already registered",
        });
      }
    }

    // --------------------------------
    // HASH PASSWORD
    // --------------------------------

    const hashedPassword = await bcrypt.hash(password, 12);

    // --------------------------------
    // CREATE USER
    // --------------------------------

    const userId = await registrationModel.createUser({
      register_number,
      name,
      email,
      password: hashedPassword,
      role,
      college_id,
      profile_image,
    });

    // --------------------------------
    // GET CREATED USER
    // --------------------------------

    const user = await registrationModel.getUserById(userId);

    return res.status(201).json({
      success: true,
      message: "Registration successful",
      data: user,
    });

  } catch (error) {
    console.error("Registration Error:", error);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Email or register number is already registered",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

module.exports = {
  registerUser,
};
