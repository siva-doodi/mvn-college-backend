const organizationSubModel = require("../../models/college-website/organizationSubModel");

const getOrganizationSubBySlug = async (req, res) => {
    try {
        const { slug } = req.params;

        if (!slug || !slug.trim()) {
            return res.status(400).json({
                success: false,
                message: "Organization slug is required",
            });
        }

        const result =
            await organizationSubModel.getOrganizationSubBySlug(slug);

        if (!result) {
            return res.status(404).json({
                success: false,
                message: "Organization not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Organization details fetched successfully",
            data: result,
        });
    } catch (error) {
        console.error("Get Organization Sub Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch organization details",
        });
    }
};

module.exports = {
    getOrganizationSubBySlug,
};