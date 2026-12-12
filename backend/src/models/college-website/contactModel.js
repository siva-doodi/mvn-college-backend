
const db = require("../../config/db");

const createContactEnquiry = async ({
  name,
  email,
  phone,
  subject,
  message,
}) => {
  const [result] = await db.query(
    `INSERT INTO contact_enquiries
      (name, email, phone, subject, message)
     VALUES (?, ?, ?, ?, ?)`,
    [name, email, phone, subject, message]
  );
  return result.insertId;
};
module.exports = {
  createContactEnquiry,
};
