const allowRoles = (...allowedRoles) => {
    return (req, res, next) => {
        try {
            if (!req.user || !req.user.role) {
                return res.status(401).json({
                    success: false,
                    message: "Unauthorized. User information not found",
                });
            }

            if (!allowedRoles.includes(req.user.role)) {
                return res.status(403).json({
                    success: false,
                    message: "Access denied. You don't have permission",
                });
            }

            next();
        } catch (error) {
            return res.status(500).json({
                success: false,
                message: "Role authorization failed",
            });
        }
    };
};

module.exports = allowRoles;