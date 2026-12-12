
"use client";

import StaticContentManager from "./StaticContentManager";

const initialData = [
    {
        id: 1,
        title: "Bachelor of Computer Applications",
        slug: "bachelor-of-computer-applications",
        text: "Develop programming, software development and computer application skills.",
        desc1: "The programme introduces students to computer applications, programming languages and software development.",
        desc2: "Students learn database management, web technologies and problem-solving skills.",
        desc3: "The course supports students who wish to pursue careers in the IT and software industries.",
        img1: "",
        status: "published",
        created_at: "2026-11-02",
    },
    {
        id: 2,
        title: "Bachelor of Commerce",
        slug: "bachelor-of-commerce",
        text: "Build a foundation in commerce, accounting and business management.",
        desc1: "The programme covers accounting, business studies, finance and commercial practices.",
        desc2: "Students develop an understanding of business operations and financial concepts.",
        desc3: "The course provides a foundation for higher education and careers in commerce.",
        img1: "",
        status: "published",
        created_at: "2026-11-03",
    },
    {
        id: 3,
        title: "Bachelor of Science",
        slug: "bachelor-of-science",
        text: "Explore scientific concepts through theoretical and practical learning.",
        desc1: "The programme provides a foundation in scientific subjects and their applications.",
        desc2: "Students develop analytical thinking and practical laboratory skills.",
        desc3: "The course supports further studies and career opportunities in science-related fields.",
        img1: "",
        status: "published",
        created_at: "2026-11-04",
    },
];

export default function Courses({ notify }) {
    return (
        <StaticContentManager
            pageTitle="Courses"
            description="Manage the courses and programme information displayed on the college website."
            initialData={initialData}
            imageLabel="Course Image"
        />
    );
}
