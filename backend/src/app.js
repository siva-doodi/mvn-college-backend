
const express = require("express");
const cors = require("cors");
const path = require("path");

const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./config/swagger");
// College Website Routes
const websiteCollegeContentRoutes = require("./routes/college-website/collegeContentRoutes");
const websiteCourseRoutes = require("./routes/college-website/courseRoutes");
const websiteCollegeProfileRoutes = require("./routes/college-website/collegeProfileRoutes");
const websiteAchievementRoutes = require("./routes/college-website/achievementRoutes");
const websiteLeadershipRoutes = require("./routes/college-website/leadershipRoutes");
const websiteWhyChooseRoutes = require("./routes/college-website/whyChooseRoutes");
const websiteFacilityRoutes = require("./routes/college-website/facilityRoutes");
const websiteAlumniRoutes = require("./routes/college-website/alumniRoutes");
const websiteLifeAtMvnRoutes = require("./routes/college-website/lifeAtMvnRoutes");
const websiteNewsEventRoutes = require("./routes/college-website/newsEventRoutes");
const websiteOrganizationRoutes = require("./routes/college-website/organizationRoutes");
const websiteCourseListRoutes = require("./routes/college-website/courseListingRoutes");
const websiteNewsListRoutes = require("./routes/college-website/newsListingRoutes");
const websiteAlumniListRoutes = require("./routes/college-website/alumniListingRoutes");
const websiteAdministrationListingRoutes = require("./routes/college-website/administrationRoutes");
const websiteOrganizationSubRoutes = require("./routes/college-website/organizationSubRoutes");
const websiteOrganizationDetailsRoutes = require("./routes/college-website/organizationDetailsRoutes");
const websiteContactRoutes = require("./routes/college-website/contactRoutes");
//---end
const authRoutes = require("./routes/auth/authRoutes");
const errorMiddleware = require("./middleware/errorMiddleware");
const registrationRoutes = require("./routes/registrationRoutes");
const collegeProfileRoutes = require("./routes/website/collegeProfileRoutes");
const aboutUsRoutes = require("./routes/website/aboutUsRoutes");
const principalRoutes = require("./routes/website/principalRoutes");
const leadershipRoutes = require("./routes/website/leadershipRoutes");
const websiteCardsRoutes = require("./routes/website/websiteCardsRoutes");
const organizationDetailsRoutes = require("./routes/website/organizationDetailsRoutes");
const collegeContactRoutes = require("./routes/website/collegeContactRoutes");
const studentRoutes = require("./routes/students/studentRoutes");
const studentRegistrationRoutes = require("./routes/students/studentRegistrationRoutes");
const studentBulkUploadRoutes = require("./routes/students/studentBulkUploadRoute");
const studentUpdateRoutes = require("./routes/students/studentUpadteRoutes");
const masterRoutes = require("./routes/master/masterRoutes");


const studentDashboardRoutes = require(
    "./routes/students/studentDashboardRoutes"
);
const studentPasswordRoutes = require(
    "./routes/auth/studentPasswordRoutes"
);
const studentPasswordStatusRoutes = require(
    "./routes/students/studentPasswordStatusRoutes"
);
const dynamicAcademicRoutes = require(
    "./routes/academics/dynamicAcademicRoutes"
);
const assessmentStudentsRoutes = require(
  "./routes/academics/assessmentStudentsRoutes"
);
const studentEnrollmentRoutes = require(
  "./routes/academics/studentEnrollmentRoutes"
);

const bulkMarksRoutes = require(
  "./routes/academics/bulkMarksRoutes"
);

const academicsetupRoutes = require("./routes/master/academicsetupRoutes");
const app = express();

// ============================================
// GLOBAL MIDDLEWARE
// ============================================

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ============================================
// STATIC FILES
// ============================================

app.use(
    "/uploads",
    express.static(path.join(__dirname, "../uploads"))
);

// ============================================
// SWAGGER DOCUMENTATION
// ============================================

app.use(
    "/api-docs",
    swaggerUi.serve,
    swaggerUi.setup(swaggerSpec, {
        explorer: true,
        customSiteTitle: "MVN College Management API",
        swaggerOptions: {
            persistAuthorization: true,
        },
    })
);

app.get("/api-docs.json", (req, res) => {
    res.status(200).json(swaggerSpec);
});


// College Website API Routes
app.use("/api/college-content", websiteCollegeContentRoutes);
app.use("/api/courses", websiteCourseRoutes);
app.use("/api/college-profile", websiteCollegeProfileRoutes);
app.use("/api/achievements", websiteAchievementRoutes);
app.use("/api/leadership", websiteLeadershipRoutes);
app.use("/api/why-choose", websiteWhyChooseRoutes);
app.use("/api/facilities", websiteFacilityRoutes);
app.use("/api/alumni", websiteAlumniRoutes);
app.use("/api/life-at-mvn", websiteLifeAtMvnRoutes);
app.use("/api/news-and-events", websiteNewsEventRoutes);
app.use("/api/organizations", websiteOrganizationRoutes);
app.use("/api/organization-sub", websiteOrganizationSubRoutes);
app.use("/api/course-list", websiteCourseListRoutes);
app.use("/api/news-list", websiteNewsListRoutes);
app.use("/api/alumni-list", websiteAlumniListRoutes);
app.use("/api/organization-list", websiteAdministrationListingRoutes);
app.use("/api/contact", websiteContactRoutes);
app.use("/api/website", websiteOrganizationDetailsRoutes);
//---end
// ============================================
// AUTH ROUTES
// ============================================

app.use("/api/auth", authRoutes);
app.use("/api/auth", registrationRoutes);
app.use("/api/college-profile", collegeProfileRoutes);
app.use("/api/website/about-us", aboutUsRoutes);
app.use("/api/website/principal", principalRoutes);
app.use("/api/website/leadership", leadershipRoutes);
app.use("/api/website/cards", websiteCardsRoutes);
app.use("/api/website/organizations",organizationDetailsRoutes);
app.use("/api/website/college-contact", collegeContactRoutes);
app.use("/api/students", studentBulkUploadRoutes);

//students routes
app.use("/api/students", studentRoutes);
app.use("/api/students", studentRegistrationRoutes);
app.use("/api/students", studentUpdateRoutes);

//master
app.use("/api/master-data", masterRoutes);
app.use("/api/academicsetup", academicsetupRoutes);
// ============================================
// HEALTH CHECK
// ============================================

app.use("/api/auth/student", studentPasswordRoutes);
app.use(
    "/api/students",
    studentPasswordStatusRoutes
);
// Dynamic academic and examination management
app.use("/api/academics", dynamicAcademicRoutes);
app.use("/api/student/dashboard", studentDashboardRoutes);
app.use("/api/academics", assessmentStudentsRoutes);
app.use(
  "/api/academics/admin/enrollment",
  studentEnrollmentRoutes
);
app.use(
  "/api/academics/admin/bulk-marks",
  bulkMarksRoutes
);
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "College Management API is running",
    });
});

// ============================================
// ERROR HANDLING
// ============================================

app.use(errorMiddleware);

// ============================================
// EXPORT APP
// ============================================

module.exports = app;
