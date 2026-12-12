
const {
  getAllListings,
} = require("../../models/college-website/listingModel");

/**
 * Reusable controller for fetching listing data.
 *
 * Supported tables:
 * - courses
 * - news_and_events
 * - alumni
 */

const createListingController = (table, sectionName) => {
  return async (req, res) => {
    try {
      // Fetch listing data from database
      const data = await getAllListings(table);

      // Success response
      return res.status(200).json({
        success: true,
        message: `${sectionName} fetched successfully`,
        total: data.length,
        data: data,
      });

    } catch (error) {
      console.error(`${sectionName} API Error:`, error);

      // Error response
      return res.status(500).json({
        success: false,
        message: `Failed to fetch ${sectionName.toLowerCase()}`,
        error: error.message,
      });
    }
  };
};

module.exports = {
  createListingController,
};
