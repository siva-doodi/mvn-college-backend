
const {
  getOrganizationsByAdministration,
} = require("../../models/college-website/administrationModel");

const getOrganizationsByAdmin = async (req, res) => {
  try {
    const { administration } = req.query;

    if (!administration || !administration.trim()) {
      return res.status(400).json({
        success: false,
        message: "Administration parameter is required",
      });
    }

    const data = await getOrganizationsByAdministration(
      administration.trim()
    );

    return res.status(200).json({
      success: true,
      message: `${administration} records fetched successfully`,
      total: data.length,
      data,
    });

  } catch (error) {
    console.error("Organization API Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch organization records",
      error: error.message,
    });
  }
};

module.exports = {
  getOrganizationsByAdmin,
};
