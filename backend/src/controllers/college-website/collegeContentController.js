
const collegeContentModel = require("../../models/college-website/collegeContentModel");

// GET: Fetch all college website content
const getCollegeContent = async (req, res) => {
  try {
    // Fetch data from all 8 tables simultaneously
   const [
  aboutCollege,
  principal,
  leadership,
  whyChooseUs,
  courses,
  facilities,
  achievements,
  lifeAtMvn,
  newsAndEvents,
  alumni,
  organizations,
  collegeInfo,
  collegeBanners
] = await Promise.all([
  collegeContentModel.getAboutCollege(),
  collegeContentModel.getPrincipal(),
  collegeContentModel.getLeadership(),
  collegeContentModel.getwhyChooseUs(),
  collegeContentModel.getCourses(),
  collegeContentModel.getFacilities(),
  collegeContentModel.getAchievements(),
  collegeContentModel.getLifeAtMvn(),
  collegeContentModel.getNewsAndEvents(),
  collegeContentModel.getAlumni(),
  collegeContentModel.getOrganizations(),
  collegeContentModel.getCollegeContact(),
  collegeContentModel.getCollegeBanners()
]);

    // Send successful response
    return res.status(200).json({
      success: true,
      message: "College content fetched successfully",

      data: {
        collegeBanners: collegeBanners,
        about_college: aboutCollege,
        principal: principal,
        leadership: leadership,
        whyChooseUs:whyChooseUs,
        courses: courses,
        facilities:facilities,
        achievements: achievements,
        life_at_mvn: lifeAtMvn,
        news_and_events: newsAndEvents,
        alumni:alumni,
        organizations: organizations,
        collegeInfo:collegeInfo
      },
    });

  } catch (error) {
    console.error("College content API error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch college content",
      error: error.message,
    });
  }
};

module.exports = {
  getCollegeContent,
};
