const errorMiddleware = (err, req, res, next) => {
    console.error("API Error:", err);

    return res.status(500).json({
        success: false,
        message: "Internal server error",
        ...(process.env.NODE_ENV === "development" && {
            error: err.message,
        }),
    });
};

module.exports = errorMiddleware;