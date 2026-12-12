"use client";

import { useContext, useState } from "react";
import { useRouter } from "next/navigation";
import { Menu, ChevronDown, LogOut } from "lucide-react";

import Icon from "./Icon";
import { AuthContext } from "@/context/AuthContext";

export default function Header({ setMenu }) {
    const router = useRouter();
    const { user, logout } = useContext(AuthContext);

    const [showProfile, setShowProfile] = useState(false);

    const handleLogout = () => {
        logout();
        setShowProfile(false);
        router.replace("/admin/login");
    };

    const userName = user?.name || "Administrator";

    const initials = userName
        .split(" ")
        .filter(Boolean)
        .map((word) => word[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();

    return (
        <header className="sticky top-0 z-20 flex items-center gap-4 border-b border-[#075e59]/10 bg-white/90 px-4 py-3 shadow-sm backdrop-blur-md sm:px-8">

            {/* Mobile Menu Button */}
            <button
                type="button"
                className="rounded-xl p-2 text-[#075e59] transition-colors hover:bg-[#f5f1e7] lg:hidden"
                onClick={() => setMenu(true)}
                aria-label="Open menu"
            >
                <Menu size={24} />
            </button>

            {/* Profile */}
            <div className="relative ml-auto">
                <button
                    type="button"
                    onClick={() => setShowProfile((prev) => !prev)}
                    className="flex items-center gap-3 rounded-2xl p-1.5 pr-3 transition-colors hover:bg-[#f5f1e7]"
                    aria-expanded={showProfile}
                    aria-label="Open profile menu"
                >
                    {/* Premium Teal Avatar */}
                    <div className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-[#075e59] to-[#0b8780] text-sm font-bold text-[#f5f1e7] shadow-sm shadow-[#075e59]/20">
                        {initials || "AD"}
                    </div>

                    <div className="hidden text-left text-sm sm:block">
                        <p className="font-bold text-[#075e59]">
                            {userName}
                        </p>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                            Administrator
                        </p>
                    </div>

                    <ChevronDown
                        size={16}
                        className={`hidden text-[#075e59] transition-transform duration-300 sm:block ${
                            showProfile ? "rotate-180" : ""
                        }`}
                    />
                </button>

                {/* Profile Dropdown */}
                {showProfile && (
                    <>
                        {/* Invisible backdrop to close dropdown */}
                        <button
                            type="button"
                            className="fixed inset-0 z-30 cursor-default"
                            onClick={() => setShowProfile(false)}
                            aria-label="Close profile menu"
                        />

                        <div className="absolute right-0 z-40 mt-2 w-56 overflow-hidden rounded-2xl border border-[#075e59]/10 bg-white shadow-[0_10px_40px_-10px_rgba(7,94,89,0.15)] animate-in fade-in slide-in-from-top-2 duration-200">
                            
                            {/* Dropdown Header */}
                            <div className="border-b border-[#075e59]/10 bg-[#f5f1e7]/50 px-5 py-4">
                                <p className="truncate text-sm font-bold text-[#075e59]">
                                    {userName}
                                </p>
                                <p className="mt-0.5 text-xs font-medium text-slate-500">
                                    Administrator
                                </p>
                            </div>

                            {/* Dropdown Items */}
                            <div className="p-2">
                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-bold text-rose-600 transition-colors hover:bg-rose-50"
                                >
                                    <LogOut size={18} />
                                    Logout
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </header>
    );
}