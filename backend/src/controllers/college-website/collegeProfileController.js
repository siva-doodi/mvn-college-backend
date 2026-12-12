const collegeProfileModel = require("../../models/college-website/collegeProfileModel");

// GET College Profile
const getCollegeProfile = async (req, res) => {
    try {
        const collegeProfile =
            await collegeProfileModel.getCollegeProfile();

        if (!collegeProfile) {
            return res.status(404).json({
                success: false,
                message: "College profile not found",
                data: null,
            });
        }

        return res.status(200).json({
            success: true,
            message: "College profile fetched successfully",
            data: collegeProfile,
        });

    } catch (error) {
        console.error("Get College Profile Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch college profile",
            error: error.message,
        });
    }
};

module.exports = {
    getCollegeProfile,
};