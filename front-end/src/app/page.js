import Link from "next/link";
import {
  BookOpen,
  ShieldCheck,
  GraduationCap,
  Users,
  ArrowRight,
} from "lucide-react";

const portals = [
  {
    title: "Admin Portal",
    description: "Manage college operations, students, staff and academic activities.",
    href: "/admin/login",
    icon: ShieldCheck,
    color: "bg-[#075e59]/10 text-[#075e59]",
    button: "Admin Login",
  },
  {
    title: "Student Portal",
    description: "Access academic information, examination results and student services.",
    href: "/student/login",
    icon: GraduationCap,
    color: "bg-[#075e59]/10 text-[#075e59]",
    button: "Student Login",
  },
  // {
  //   title: "Staff Portal",
  //   description: "Manage academic activities, student records and staff services.",
  //   href: "/staff/login",
  //   icon: Users,
  //   color: "bg-[#075e59]/10 text-[#075e59]",
  //   button: "Staff Login",
  // },
];

export default function HomePage() {
  return (
    // min-h-screen and flex-col ensures the footer stays at the bottom, 
    // overflow-hidden prevents unwanted scrollbars from background blobs.
    <main className="min-h-screen bg-[#f5f1e7] flex flex-col relative overflow-hidden selection:bg-[#075e59] selection:text-white">
      
      {/* Background Blobs - kept subtle and within bounds */}
      <div className="absolute top-[-10%] left-[-10%] w-[400px] h-[400px] bg-[#075e59]/5 rounded-full blur-3xl -z-10 pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-[#075e59]/5 rounded-full blur-3xl -z-10 pointer-events-none"></div>

      {/* HEADER - Reduced padding to save vertical space */}
      <header className="w-full relative z-10 pt-6 pb-4 sm:pt-8 sm:pb-6">
        <div className="max-w-7xl mx-auto px-6 flex items-center gap-3">
          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-[#075e59] rounded-xl flex items-center justify-center shadow-md shadow-[#075e59]/20">
            <BookOpen className="text-[#f5f1e7]" size={22} />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-extrabold text-[#075e59] tracking-tight leading-tight">
              MVN JS & RVR COLLEGE
            </h1>
            <p className="text-[10px] sm:text-xs font-semibold text-[#075e59]/70 tracking-widest uppercase mt-0.5">
              Management Portal
            </p>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT - flex-1 and justify-center centers the content in remaining space */}
      <section className="flex-1 flex flex-col items-center justify-center px-5 py-8 relative z-10">
        <div className="max-w-6xl w-full">
          
          {/* Hero Text - Significantly reduced margins and sizes */}
          <div className="text-center mb-10 sm:mb-12 flex flex-col items-center">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 bg-white shadow-sm border border-[#075e59]/10 text-[#075e59] rounded-full text-[10px] sm:text-xs font-bold tracking-wide mb-4">
              <span className="w-1.5 h-1.5 rounded-full bg-[#075e59] animate-pulse"></span>
              WELCOME TO MVN JS & RVR COLLEGE
            </span>

            <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-[#075e59] mb-4 tracking-tight leading-tight">
              College Management Portal
            </h2>

            <p className="text-sm sm:text-base text-slate-600 max-w-xl mx-auto leading-relaxed">
              Access your dedicated portal to manage academic activities, college administration, and student services seamlessly.
            </p>
          </div>

          {/* CARDS - Changed to md:grid-cols-2 and max-w-4xl to center properly when only 2 cards exist */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6 max-w-4xl mx-auto">
            {portals.map((portal) => {
              const Icon = portal.icon;

              return (
                <div
                  key={portal.title}
                  className="group bg-white rounded-2xl p-6 border border-[#075e59]/10 shadow-[0_4px_20px_rgb(0,0,0,0.03)] hover:shadow-[0_10px_30px_rgb(7,94,89,0.1)] hover:-translate-y-1 transition-all duration-300 ease-out relative flex flex-col"
                >
                  <div className="absolute top-0 left-0 w-full h-1 bg-[#075e59] rounded-t-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${portal.color} mb-5 group-hover:scale-110 group-hover:bg-[#075e59] group-hover:text-white transition-all duration-300`}>
                    <Icon size={24} strokeWidth={2} />
                  </div>

                  <h3 className="text-xl font-bold text-[#075e59] mb-2 tracking-tight">
                    {portal.title}
                  </h3>

                  <p className="text-sm text-slate-500 leading-relaxed flex-grow mb-6">
                    {portal.description}
                  </p>

                  <Link
                    href={portal.href}
                    className="w-full h-11 rounded-lg bg-[#075e59] text-[#f5f1e7] flex items-center justify-center gap-2 text-sm font-bold shadow-sm hover:bg-[#054a46] transition-all duration-300"
                  >
                    {portal.button}
                    <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform duration-300" />
                  </Link>
                </div>
              );
            })}
          </div>

        </div>
      </section>

      {/* FOOTER - Added krionatech and made it compact */}
      <footer className="w-full border-t border-[#075e59]/10 py-4 relative z-10 mt-auto bg-white/40 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="text-[11px] sm:text-xs font-medium text-[#075e59]/70 order-2 sm:order-1">
            © {new Date().getFullYear()} MVN JS & RVR COLLEGE. All rights reserved.
          </p>
          <p className="text-[11px] sm:text-xs font-medium text-[#075e59]/70 order-1 sm:order-2">
            Designed and developed by{" "}
            <a 
              href="https://krionatech.com/" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="font-bold text-[#075e59] hover:text-[#075e59]/70 hover:underline transition-all"
            >
              krionatech
            </a>
          </p>
        </div>
      </footer>

    </main>
  );
}