const OrganizationDetails = require("../../models/college-website/organizationDetailsModel");

const getOrganizationDetailsBySlug = async (req, res) => {
    try {
        const { slug } = req.params;

        const data =
            await OrganizationDetails.getOrganizationDetailsBySlug(slug);

        if (!data.length) {
            return res.status(404).json({
                success: false,
                message: "Organization details not found",
                data: [],
            });
        }

        return res.status(200).json({
            success: true,
            message: "Organization details fetched successfully",
            data,
        });
    } catch (error) {
        console.error("Get Organization Details Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

module.exports = {
    getOrganizationDetailsBySlug,
};