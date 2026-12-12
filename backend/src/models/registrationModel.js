
const db = require("../config/db");

const findByEmail = async (email) => {
  const [rows] = await db.execute(
    "SELECT id FROM users WHERE email = ? LIMIT 1",
    [email]
  );

  return rows[0] || null;
};

const findByRegisterNumber = async (registerNumber) => {
  const [rows] = await db.execute(
    "SELECT id FROM users WHERE register_number = ? LIMIT 1",
    [registerNumber]
  );

  return rows[0] || null;
};

const createUser = async (userData) => {
  const {
    register_number,
    name,
    email,
    password,
    role,
    college_id,
    profile_image,
  } = userData;

  const [result] = await db.execute(
    `INSERT INTO users (
      register_number,
      name,
      email,
      password,
      role,
      college_id,
      profile_image,
      status,
      email_verified,
      is_active
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'active', 0, 1)`,
    [
      register_number,
      name,
      email,
      password,
      role,
      college_id,
      profile_image,
    ]
  );

  return result.insertId;
};

const getUserById = async (id) => {
  const [rows] = await db.execute(
    `SELECT
      id,
      register_number,
      name,
      email,
      role,
      college_id,
      profile_image,
      status,
      email_verified,
      created_at
    FROM users
    WHERE id = ?
    LIMIT 1`,
    [id]
  );

  return rows[0] || null;
};

module.exports = {
  findByEmail,
  findByRegisterNumber,
  createUser,
  getUserById,
};
