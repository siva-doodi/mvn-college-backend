
const { createContactEnquiry } = require("../../models/college-website/contactModel");

const allowedSubjects = [
  "admissions",
  "academic",
  "examination",
  "general",
];

const submitContactEnquiry = async (req, res) => {
  try {
    let { name, email, phone, subject, message } = req.body || {};

    // Required field validation
    if (
      !name?.trim() ||
      !email?.trim() ||
      !phone?.trim() ||
      !subject ||
      !message?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "All fields are required.",
      });
    }

    // Normalize input
    name = name.trim().replace(/\s+/g, " ");
    email = email.trim().toLowerCase();
    phone = phone.trim();
    subject = subject.trim();
    message = message.trim();

    // Name validation
    if (name.length < 2 || name.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Name must contain 2 to 100 characters.",
      });
    }

    if (!/^[\p{L}\p{M} .'-]+$/u.test(name)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid name.",
      });
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    if (email.length > 150 || !emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    // Indian phone validation
    const normalizedPhone = phone.replace(/[\s-]/g, "");
    const phoneRegex = /^(?:\+91|91)?[6-9]\d{9}$/;

    if (!phoneRegex.test(normalizedPhone)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid 10-digit Indian mobile number.",
      });
    }

    // Subject validation
    if (!allowedSubjects.includes(subject)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid enquiry type.",
      });
    }

    // Message validation
    if (message.length < 10 || message.length > 2000) {
      return res.status(400).json({
        success: false,
        message: "Message must contain 10 to 2000 characters.",
      });
    }

    const enquiryId = await createContactEnquiry({
      name,
      email,
      phone: normalizedPhone,
      subject,
      message,
    });

    return res.status(201).json({
      success: true,
      message: "Your enquiry has been submitted successfully.",
      data: {
        id: enquiryId,
      },
    });
  } catch (error) {
    console.error("Contact Enquiry API Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to submit your enquiry. Please try again later.",
    });
  }
};

module.exports = {
  submitContactEnquiry,
};
