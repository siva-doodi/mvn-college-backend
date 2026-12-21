const jwt = require("jsonwebtoken");
const User = require("../models/auth/authModel");

const verifyToken = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Access token is required",
            });
        }

        const token = authHeader.split(" ")[1];

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Invalid authorization header",
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET, {
            algorithms: ["HS256"],
            issuer: "college-api",
        });

        const user = await User.findByPk(decoded.sub);

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "User account not found",
            });
        }

        if (user.role !== decoded.role) {
            return res.status(403).json({
                success: false,
                message: "User role has changed. Please login again",
            });
        }

        req.user = {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            register_number: user.register_number,
            college_id: user.college_id
        };

        next();
    } catch (error) {
        if (
            error.name === "TokenExpiredError" ||
            error.name === "JsonWebTokenError" ||
            error.name === "NotBeforeError"
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired token. Please login again",
            });
        }

        next(error);
    }
};

// Role-based authorization
const allowRoles = (...roles) => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to access this resource",
            });
        }

        next();
    };
};


module.exports = {
    verifyToken,
    allowRoles,
};