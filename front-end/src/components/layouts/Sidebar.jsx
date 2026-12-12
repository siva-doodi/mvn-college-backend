"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV } from "@/constants/admin";
import Icon from "./Icon";

// Import your logo here. Adjust the path if necessary.
import logo from "@/logo.png"; 

export default function Sidebar({ menu, setMenu }) {
    const pathname = usePathname();

    const [openGroups, setOpenGroups] = useState([]);

    useEffect(() => {
        const activeGroups = NAV
            .filter(
                (item) =>
                    item.children &&
                    item.children.some(
                        (child) =>
                            pathname === child.href ||
                            pathname.startsWith(child.href + "/")
                    )
            )
            .map((item) => item.key);

        setOpenGroups(activeGroups);
    }, [pathname]);

    const isChildActive = (child) =>
        pathname === child.href || pathname.startsWith(child.href + "/");

    const isGroupActive = (item) => item.children?.some(isChildActive);

    const toggleGroup = (key) => {
        setOpenGroups((prev) =>
            prev.includes(key)
                ? prev.filter((k) => k !== key)
                : [...prev, key]
        );
    };

    // Base classes for links - added 'truncate' and 'shrink-0' logic
    const linkBase =
        "flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-all duration-200";

    const scrollbar =
        "[scrollbar-width:thin] [scrollbar-color:rgba(245,241,231,0.2)_transparent] " +
        "[&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent " +
        "[&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#f5f1e7]/20 " +
        "hover:[&::-webkit-scrollbar-thumb]:bg-[#f5f1e7]/40";

    return (
        <>
            <aside
                className={`fixed inset-y-0 left-0 z-40 flex w-64 transform flex-col bg-gradient-to-b from-[#032b29] via-[#054a46] to-[#075e59] text-[#f5f1e7] shadow-2xl transition-transform duration-300 ease-in-out lg:translate-x-0 ${
                    menu ? "translate-x-0" : "-translate-x-full"
                }`}
            >
                {/* Logo Area - Increased Size, No Text */}
                <div className="flex shrink-0 items-center px-6 py-6 h-[88px]">
                    <img 
                        src={logo.src} 
                        alt="Logo" 
                        className="h-35 w-auto object-contain" 
                    />
                </div>

                <div className="mx-6 h-px shrink-0 bg-[#f5f1e7]/10" />

                {/* Navigation */}
                <nav
                    className={`min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-4 ${scrollbar}`}
                >
                    {NAV.map((item) => {
                        if (item.children) {
                            const open = openGroups.includes(item.key);
                            const groupActive = isGroupActive(item);

                            return (
                                <div key={item.key}>
                                    <button
                                        type="button"
                                        onClick={() => toggleGroup(item.key)}
                                        aria-expanded={open}
                                        className={`${linkBase} ${
                                            groupActive
                                                ? "bg-[#f5f1e7]/15 text-white shadow-sm"
                                                : "text-[#f5f1e7]/70 hover:bg-[#f5f1e7]/10 hover:text-white"
                                        }`}
                                    >
                                        {/* FORCE ICON SIZE HERE */}
                                        <div className="shrink-0 flex items-center justify-center">
                                            <Icon d={item.icon} className="h-5 w-5" />
                                        </div>

                                        <span className="truncate flex-1 text-left">
                                            {item.label}
                                        </span>

                                        <Icon
                                            d="M6 9l6 6 6-6"
                                            className={`ml-auto shrink-0 h-4 w-4 transition-transform duration-300 ${
                                                open ? "rotate-180" : ""
                                            } ${groupActive ? "text-white" : "text-[#f5f1e7]/50"}`}
                                        />
                                    </button>

                                    <div
                                        className={`grid transition-all duration-300 ease-in-out ${
                                            open
                                                ? "grid-rows-[1fr] opacity-100"
                                                : "grid-rows-[0fr] opacity-0"
                                        }`}
                                    >
                                        <div className="overflow-hidden">
                                            <div className="relative ml-6 mt-1 space-y-1 pb-2 pl-4">
                                                <span className="absolute bottom-2 left-0 top-1 w-px bg-[#f5f1e7]/15" />

                                                {item.children.map((child) => {
                                                    const active = isChildActive(child);

                                                    return (
                                                        <Link
                                                            key={child.key}
                                                            href={child.href}
                                                            onClick={() => setMenu(false)}
                                                            className={`relative flex items-center rounded-lg px-3 py-2 text-[13px] font-medium transition-all duration-200 ${
                                                                active
                                                                    ? "bg-[#f5f1e7]/10 font-bold text-white"
                                                                    : "text-[#f5f1e7]/60 hover:bg-[#f5f1e7]/5 hover:text-[#f5f1e7]"
                                                            }`}
                                                        >
                                                            {active && (
                                                                <span className="absolute -left-[17px] top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-[#f5f1e7] shadow-[0_0_8px_rgba(245,241,231,0.8)]" />
                                                            )}

                                                            <span className="truncate">
                                                                {child.label}
                                                            </span>
                                                        </Link>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        }

                        const active = pathname === item.href;

                        return (
                            <Link
                                key={item.key}
                                href={item.href}
                                onClick={() => setMenu(false)}
                                className={`${linkBase} ${
                                    active
                                        ? "bg-[#f5f1e7]/15 text-white shadow-sm"
                                        : "text-[#f5f1e7]/70 hover:bg-[#f5f1e7]/10 hover:text-white"
                                }`}
                            >
                                {/* FORCE ICON SIZE HERE */}
                                <div className="shrink-0 flex items-center justify-center">
                                    <Icon d={item.icon} className="h-5 w-5" />
                                </div>

                                <span className="truncate flex-1 text-left">
                                    {item.label}
                                </span>

                                {active && (
                                    <span className="shrink-0 ml-auto h-1.5 w-1.5 rounded-full bg-[#f5f1e7] shadow-[0_0_8px_rgba(245,241,231,0.8)]" />
                                )}
                            </Link>
                        );
                    })}
                </nav>
            </aside>

            {/* Mobile Overlay */}
            {menu && (
                <div
                    className="fixed inset-0 z-30 bg-black/50 backdrop-blur-sm transition-opacity lg:hidden"
                    onClick={() => setMenu(false)}
                />
            )}
        </>
    );
}