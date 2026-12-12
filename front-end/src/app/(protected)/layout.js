
"use client";

import { useState } from "react";
import { Header, Sidebar } from "@/components";

export default function ProtectedLayout({ children }) {
  const [menu, setMenu] = useState(false);

  return (
    <div className="flex min-h-screen w-full bg-slate-50">

      {/* SIDEBAR */}
      <Sidebar
        menu={menu}
        setMenu={setMenu}
      />

      {/* MAIN CONTENT AREA */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">

        {/* HEADER */}
        <Header setMenu={setMenu} />

        {/* PAGE CONTENT */}
        <main className="min-w-0 flex-1 px-3 py-4 sm:px-5 sm:py-5 xl:px-6">

          <div className="mx-auto w-full min-w-0">
            {children}
          </div>

        </main>

      </div>

    </div>
  );
}
