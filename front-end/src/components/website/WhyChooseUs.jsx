
"use client";

import StaticContentManager from "./StaticContentManager";

const initialData = [
    {
        id: 1,
        title: "Why Choose MVN College?",
        slug: "why-choose-mvn-college",
        text: "Discover the advantages of studying at MVN College.",
        desc1: "Experienced faculty members provide quality education and guidance to students.",
        desc2: "Modern classrooms, laboratories and learning facilities support academic development.",
        desc3: "We encourage students to develop knowledge, confidence, leadership and professional skills.",
        img1: "",
        status: "published",
        created_at: "2026-11-02",
    },
    {
        id: 2,
        title: "Experienced Faculty",
        slug: "experienced-faculty",
        text: "Learn from experienced and dedicated teaching professionals.",
        desc1: "Our faculty members support students through classroom teaching, mentoring and practical learning.",
        desc2: "Students receive academic guidance and encouragement throughout their education.",
        desc3: "",
        img1: "",
        status: "published",
        created_at: "2026-11-03",
    },
    {
        id: 3,
        title: "Career Development",
        slug: "career-development",
        text: "Prepare for future career opportunities.",
        desc1: "We encourage students to improve their communication, technical and professional skills.",
        desc2: "Various learning activities help students prepare for their careers.",
        desc3: "",
        img1: "",
        status: "draft",
        created_at: "2026-11-04",
    },
];

export default function WhyChooseUs({ notify }) {
    return (
        <StaticContentManager
            pageTitle="Why Choose Us"
            description="Manage why students should choose our college."
            initialData={initialData}
            imageLabel="Why Choose Us Image"
        />
    );
}
