"use client";

import { useState } from "react";

import {
  Settings2,
  Database,
  BookOpen,
  ClipboardList,
  ChevronRight,
  GraduationCap,
  Layers3,
  CalendarDays,
  Building2,
  UsersRound,
} from "lucide-react";

import MasterPage from "../../master/page";
import RegulationsPanel from "./RegulationsPanel";
import SectionsPanel from "./SectionsPanel";
import ExaminationTypesPage from "../../examinations/types/page";

const TABS = [
  {
    id: "master",
    label: "Academic Structure",
    description:
      "Departments, programs, sessions, semesters and subjects",
    icon: Database,
  },
  {
    id: "regulations",
    label: "Regulations",
    description: "Manage academic regulations",
    icon: BookOpen,
  },
  {
    id: "sections",
    label: "Student Sections",
    description: "Create and manage program-wise sections",
    icon: UsersRound,
  },
  {
    id: "exam-types",
    label: "Examination Types",
    description: "Configure examination categories",
    icon: ClipboardList,
  },
];

const STRUCTURE_ITEMS = [
  {
    label: "Departments",
    icon: Building2,
  },
  {
    label: "Degree Programs",
    icon: GraduationCap,
  },
  {
    label: "Academic Sessions",
    icon: CalendarDays,
  },
  {
    label: "Years & Semesters",
    icon: Layers3,
  },
  {
    label: "Subjects & Labs",
    icon: BookOpen,
  },
];

export default function AcademicSetupPage() {
  const [activeTab, setActiveTab] = useState("master");

  const selectedTab = TABS.find(
    (item) => item.id === activeTab
  );

  return (
    <div className="min-w-0 space-y-5 pb-10 selection:bg-[#075e59] selection:text-white">

      {/* PAGE HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-500">
            <span>Academic Management</span>

            <ChevronRight size={13} />

            <span className="text-[#075e59]">
              Academic Setup
            </span>
          </div>

          <div className="flex items-center gap-3">

            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#075e59] text-white">
              <Settings2 size={24} />
            </div>

            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#075e59] sm:text-3xl">
                Academic Setup
              </h1>

              <p className="mt-1 text-xs font-medium text-slate-500 sm:text-sm">
                Manage your college academic configuration in one place.
              </p>
            </div>

          </div>
        </div>

      </div>

      {/* MAIN NAVIGATION */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">

        {TABS.map((tab, index) => {
          const Icon = tab.icon;
          const selected = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              aria-pressed={selected}
              onClick={() => setActiveTab(tab.id)}
              className={`group relative flex items-start gap-3 overflow-hidden rounded-2xl border p-4 text-left transition-all duration-200 ${
                selected
                  ? "border-[#075e59] bg-[#075e59] text-white shadow-md"
                  : "border-[#075e59]/10 bg-white text-[#075e59] hover:border-[#075e59]/40 hover:shadow-sm"
              }`}
            >

              <div
                className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                  selected
                    ? "bg-white/15 text-white"
                    : "bg-[#075e59]/10 text-[#075e59]"
                }`}
              >
                <Icon size={20} />
              </div>

              <div className="min-w-0 flex-1">

                <p
                  className={`mb-1 text-[10px] font-bold uppercase tracking-wider ${
                    selected
                      ? "text-white/60"
                      : "text-slate-400"
                  }`}
                >
                  Section 0{index + 1}
                </p>

                <p className="text-sm font-extrabold">
                  {tab.label}
                </p>

                <p
                  className={`mt-1 text-xs leading-relaxed ${
                    selected
                      ? "text-white/75"
                      : "text-slate-500"
                  }`}
                >
                  {tab.description}
                </p>

              </div>

              <ChevronRight
                size={15}
                className="mt-1 shrink-0 opacity-60"
              />

            </button>
          );
        })}

      </div>

      {/* ACADEMIC STRUCTURE OVERVIEW */}
      {activeTab === "master" && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#075e59]/10 bg-white px-4 py-3">

          {STRUCTURE_ITEMS.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="inline-flex items-center gap-2 rounded-lg bg-[#f5f1e7] px-3 py-2 text-xs font-bold text-[#075e59]"
              >
                <Icon size={15} />
                {item.label}
              </div>
            );
          })}

        </div>
      )}

      {/* CURRENT SECTION */}
      <div className="flex items-center justify-between border-b border-[#075e59]/10 pb-3">

        <div className="flex items-center gap-2">

          <span className="h-5 w-1 rounded-full bg-[#075e59]" />

          <h2 className="text-lg font-extrabold text-[#075e59]">
            {selectedTab?.label}
          </h2>

        </div>

        <span className="hidden text-xs font-medium text-slate-400 sm:block">
          Academic Management
        </span>

      </div>

      {/* EXISTING AND NEW MODULES */}
      <div className="min-w-0">

        {activeTab === "master" && (
          <MasterPage embedded />
        )}

        {activeTab === "regulations" && (
          <RegulationsPanel />
        )}

        {activeTab === "sections" && (
          <SectionsPanel />
        )}

        {activeTab === "exam-types" && (
          <ExaminationTypesPage />
        )}

      </div>

    </div>
  );
}