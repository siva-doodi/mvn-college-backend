const contentModel = require("../../models/college-website/contentModel");

const allowedTables = [
  "achievements",
  "leadership",
  "why_choose_use",
  "courses",
  "facilities",
  "alumni",
  "life_at_mvn",
  "news_and_events",
  "organizations",
];

// Reusable controller
const createContentController = (table) => {
  return async (req, res) => {
    try {
      const { slug } = req.params;

      // Validate table
      if (!allowedTables.includes(table)) {
        return res.status(400).json({
          success: false,
          message: "Invalid content table",
        });
      }

      // Validate slug
      if (!slug || !slug.trim()) {
        return res.status(400).json({
          success: false,
          message: "Slug is required",
        });
      }

      // Fetch content from model
      const content = await contentModel.getContentBySlug(
        table,
        slug.trim()
      );

      // If content does not exist
      if (!content) {
        return res.status(404).json({
          success: false,
          message: "Content not found",
        });
      }

      // Success response
      return res.status(200).json({
        success: true,
        message: "Content fetched successfully",
        data: content,
      });
    } catch (error) {
      console.error("Content API Error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to fetch content",
      });
    }
  };
};

module.exports = {
  createContentController,
};