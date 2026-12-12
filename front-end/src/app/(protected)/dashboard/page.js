"use client";

import { useState } from "react";
import DashboardOverview from "@/components/dashboard/DashboardOverview";

const seed = [
    {
        id: 1,
        roll: "CS101",
        name: "Aarav Sharma",
        email: "aarav@college.edu",
        dept: "Computer Science",
        year: 3,
        status: "Active",
        results: { Maths: 88, DSA: 92, DBMS: 85 },
    },
    {
        id: 2,
        roll: "EC204",
        name: "Priya Reddy",
        email: "priya@college.edu",
        dept: "Electronics",
        year: 2,
        status: "Active",
        results: { Circuits: 76, Signals: 81 },
    },
    {
        id: 3,
        roll: "ME310",
        name: "Rahul Verma",
        email: "rahul@college.edu",
        dept: "Mechanical",
        year: 4,
        status: "Inactive",
        results: { Thermo: 58, Design: 64 },
    },
    {
        id: 4,
        roll: "CE115",
        name: "Sneha Patel",
        email: "sneha@college.edu",
        dept: "Civil",
        year: 1,
        status: "Active",
        results: {},
    },
    {
        id: 5,
        roll: "BU222",
        name: "Kiran Kumar",
        email: "kiran@college.edu",
        dept: "Business",
        year: 2,
        status: "Active",
        results: { Finance: 91, Marketing: 87 },
    },
];

export default function DashboardPage() {
    const [students] = useState(seed);

    return <DashboardOverview students={students} />;
}