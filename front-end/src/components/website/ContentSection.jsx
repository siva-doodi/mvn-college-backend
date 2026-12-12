
"use client";

import { useState } from "react";
import AboutUs from "./AboutUs";
import Leadership from "./Leadership";
import Principal from "./Principal";

const TABS = [
  { key: "about", label: "About Us", Component: AboutUs },
  { key: "leadership", label: "Leadership", Component: Leadership },
  { key: "principal", label: "Principal", Component: Principal },
];

export default function ContentSection({ notify = () => {} }) {
  const [tab, setTab] = useState("about");

  const ActiveComponent =
    TABS.find((item) => item.key === tab)?.Component || AboutUs;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Website Content</h1>
        <p className="text-sm text-slate-500">
          Manage About Us, Leadership and Principal content displayed on your college website.
        </p>
      </div>

      <div className="flex flex-wrap gap-1 rounded-2xl bg-white p-1.5 shadow-sm ring-1 ring-slate-200">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`rounded-xl px-5 py-2.5 text-sm font-semibold transition ${
              tab === item.key
                ? "bg-indigo-600 text-white shadow"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <ActiveComponent notify={notify} />
    </div>
  );
}
