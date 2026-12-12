
export const DEPTS = [
  "Computer Science",
  "Electronics",
  "Mechanical",
  "Civil",
  "Business",
];

export const NAV = [
  // ========================================
  // DASHBOARD
  // ========================================
  {
    key: "dashboard",
    label: "Dashboard",
    icon: "M3 12l9-9 9 9M5 10v10h5v-6h4v6h5V10",
    href: "/dashboard",
  },

  // ========================================
  // STUDENT MANAGEMENT
  // ========================================
  {
    key: "students",
    label: "Student Management",
    icon: "M17 20h5v-2a4 4 0 00-3-3.9M9 20H4v-2a4 4 0 013-3.9m6-3.1a4 4 0 100-8 4 4 0 000 8z",
    children: [
      {
        key: "manage-students",
        label: "Manage Students",
        href: "/students",
      },
      {
        key: "academic-enrollment",
        label: "Enrollment & Promotion",
        href: "/academics/enrollment",
      },
      {
        key: "student-password-status",
        label: "Student Password Status",
        href: "/students/password-status",
      },
    ],
  },

  // ========================================
  // COMPLETE ACADEMIC SETUP
  // ========================================
  {
    key: "academic-management",
    label: "Academic Setup",
    icon: "M4 19.5A2.5 2.5 0 016.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z",
    href: "/academics/regulations",
  },

  // ========================================
  // EXAMINATION & RESULTS
  // ========================================
  {
  key: "examination-management",
  label: "Examination & Results",
  icon: "M9 12l2 2 4-4M7 3h10a2 2 0 012 2v15a2 2 0 01-2 2H7a2 2 0 01-2-2V5a2 2 0 012-2z",
  href: "/examinations",
},

  // ========================================
  // WEBSITE MANAGEMENT
  // ========================================
  {
    key: "website-pages",
    label: "Website Pages",
    icon: "M3 5h18v14H3zM3 9h18M7 7h.01M10 7h.01",
    children: [
      {
        key: "website-header",
        label: "Website Header",
        href: "/website-header",
      },
      {
        key: "website-content",
        label: "Website Content",
        href: "/website-content",
      },
      {
        key: "why-choose-us",
        label: "Why Choose Us",
        href: "/WhyChooseUs",
      },
      {
        key: "organizations",
        label: "ORG Chart",
        href: "/organizations",
      },
      {
        key: "courses",
        label: "Courses",
        href: "/courses",
      },
      {
        key: "facilities",
        label: "Facilities",
        href: "/facilities",
      },
      {
        key: "life-at-mvn",
        label: "Life at MVN",
        href: "/life-at-mvn",
      },
      {
        key: "news-events",
        label: "News & Events",
        href: "/newsevents",
      },
      {
        key: "achievements",
        label: "Achievements",
        href: "/achievements",
      },
      {
        key: "alumni",
        label: "Alumni",
        href: "/alumni",
      },
      {
        key: "college-contact",
        label: "College Contact",
        href: "/college-contact",
      },
    ],
  },

  // ========================================
  // EXISTING RESULTS
  // ========================================
  // {
  //   key: "results",
  //   label: "Results",
  //   icon: "M9 12l2 2 4-4M7 4h10a2 2 0 012 2v14l-4-2-3 2-3-2-4 2V6a2 2 0 012-2z",
  //   href: "/results",
  // },
];
