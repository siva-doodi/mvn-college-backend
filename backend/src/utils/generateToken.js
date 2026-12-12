const jwt = require("jsonwebtoken");

const generateToken = (user) => {
    return jwt.sign(
        {
            sub: String(user.id),
            role: user.role,
        },
        process.env.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRES_IN || "1d",
            algorithm: "HS256",
            issuer: "college-api",
        }
    );
};

module.exports = generateToken;