"use client";

import { useState } from "react";

import {
  FileSpreadsheet,
  ClipboardList,
  ClipboardCheck,
  GraduationCap,
  Settings2,
} from "lucide-react";

import Link from "next/link";

import BulkMarksUploadPage from "./bulk-upload/page";
import StudentMarksEntryPage from "./marks/page";
import ResultPublicationPage from "./publication/page";

const tabs = [
  {
    id: "bulk",
    label: "Bulk Excel Upload",
    description: "Upload multiple subject marks",
    icon: FileSpreadsheet,
  },
  {
    id: "manual",
    label: "Individual Marks Entry",
    description: "Enter and update student marks",
    icon: ClipboardList,
  },
  {
    id: "publication",
    label: "Publish Results",
    description: "Review and publish results",
    icon: ClipboardCheck,
  },
];

export default function ExaminationManagementPage() {
  const [activeTab, setActiveTab] = useState("bulk");

  return (
    <div className="min-w-0 space-y-5 pb-10">

      {/* PAGE HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div className="flex items-center gap-4">

          <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[#075e59] text-white shadow-sm">
            <GraduationCap size={29} />
          </div>

          <div>
            <p className="mb-1 text-xs font-bold text-slate-500">
              Academic Administration
            </p>

            <h1 className="text-2xl font-extrabold text-[#075e59] sm:text-3xl">
              Examination & Results
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Manage examinations, student marks and results.
            </p>
          </div>

        </div>

        <Link
          href="/examinations/assessments"
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#075e59]/20 bg-white px-4 py-3 text-sm font-bold text-[#075e59] transition hover:bg-[#075e59]/5"
        >
          <Settings2 size={18} />
          Assessment Configuration
        </Link>

      </div>

      {/* EXAMINATION NAVIGATION */}

      <section className="rounded-2xl border border-[#075e59]/10 bg-white p-2 shadow-sm">

        <div
          role="tablist"
          aria-label="Examination management"
          className="grid grid-cols-1 gap-2 sm:grid-cols-3"
        >

          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={`panel-${tab.id}`}
                id={`tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`group flex items-center gap-3 rounded-xl p-3 text-left transition-all duration-200 sm:p-4 ${
                  active
                    ? "bg-[#075e59] text-white shadow-sm"
                    : "bg-[#f5f1e7]/50 text-[#075e59] hover:bg-[#f5f1e7]"
                }`}
              >

                <div
                  className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                    active
                      ? "bg-white/15"
                      : "bg-[#075e59]/10"
                  }`}
                >
                  <Icon size={21} />
                </div>

                <div className="min-w-0">
                  <p className="text-sm font-extrabold">
                    {tab.label}
                  </p>

                  <p
                    className={`mt-1 text-xs ${
                      active
                        ? "text-white/70"
                        : "text-slate-500"
                    }`}
                  >
                    {tab.description}
                  </p>
                </div>

              </button>
            );
          })}

        </div>

      </section>

      {/* BULK EXCEL UPLOAD */}

      {activeTab === "bulk" && (
        <section
          role="tabpanel"
          id="panel-bulk"
          aria-labelledby="tab-bulk"
          className="min-w-0"
        >
          <BulkMarksUploadPage />
        </section>
      )}

      {/* INDIVIDUAL MARKS ENTRY */}

      {activeTab === "manual" && (
        <section
          role="tabpanel"
          id="panel-manual"
          aria-labelledby="tab-manual"
          className="min-w-0"
        >
          <StudentMarksEntryPage />
        </section>
      )}

      {/* RESULT PUBLICATION */}

      {activeTab === "publication" && (
        <section
          role="tabpanel"
          id="panel-publication"
          aria-labelledby="tab-publication"
          className="min-w-0"
        >
          <ResultPublicationPage />
        </section>
      )}

    </div>
  );
}