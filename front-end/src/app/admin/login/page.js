"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";

// Import the logo from your src folder
import logo from "@/logo.png"; 

const Icon = ({ d, className = "h-5 w-5" }) => (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
    >
        <path d={d} />
    </svg>
);

export default function LoginPage() {
    const router = useRouter();

    const {
        login,
        loading: authLoading,
        isAuthenticated,
        role,
    } = useAuth();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [show, setShow] = useState(false);
    const [remember, setRemember] = useState(true);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    // Redirect already authenticated admin
    useEffect(() => {
        if (!authLoading && isAuthenticated && role === "admin") {
            router.replace("/dashboard");
        }
    }, [authLoading, isAuthenticated, role, router]);

    // Login
    const submit = async (e) => {
        e.preventDefault();
        setError("");

        const normalizedEmail = email.trim();

        if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
            return setError("Enter a valid email address.");
        }

        if (password.length < 6) {
            return setError("Password must be at least 6 characters.");
        }

        setLoading(true);

        try {
            await login("admin", {
                email: normalizedEmail,
                password,
            });

            router.replace("/dashboard");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Something went wrong. Try again."
            );
        } finally {
            setLoading(false);
        }
    };

    // Field styling
    const field =
        "w-full rounded-xl border border-slate-200 bg-[#f5f1e7]/50 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-[#075e59] focus:bg-white focus:ring-4 focus:ring-[#075e59]/10";

    // Authentication initialization
    if (authLoading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-[#f5f1e7]">
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#075e59]/20 border-t-[#075e59]" />
            </div>
        );
    }

    // Already authenticated admin
    if (isAuthenticated && role === "admin") {
        return (
            <div className="flex min-h-screen items-center justify-center bg-[#f5f1e7]">
                <div className="text-center">
                    <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#075e59]/20 border-t-[#075e59]" />
                    <p className="mt-4 text-sm font-medium text-[#075e59]">
                        Redirecting to dashboard...
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="grid min-h-screen lg:grid-cols-2 selection:bg-[#075e59] selection:text-white">

            {/* Brand panel */}
            <section className="relative hidden overflow-hidden bg-gradient-to-br from-[#04302d] via-[#075e59] to-[#0b8780] p-12 text-white lg:flex lg:flex-col lg:justify-between">

                {/* Decorative blobs */}
                <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-[#f5f1e7]/10 blur-3xl" />
                <div className="absolute -bottom-32 -right-20 h-[30rem] w-[30rem] rounded-full bg-teal-300/10 blur-3xl" />

                {/* Desktop Logo (Increased massive size) */}
                <div className="relative flex items-center -ml-4"> 
                    <img 
                        src={logo.src} 
                        alt="Campus Logo" 
                        className="h-32 lg:h-40 w-auto object-contain" 
                    />
                </div>

                <div className="relative max-w-md z-10">
    <h1 className="text-4xl lg:text-5xl font-extrabold leading-[1.15] tracking-tight">
        The central hub for institutional excellence.
    </h1>

    <p className="mt-6 text-[#f5f1e7]/80 text-lg leading-relaxed">
        Empower your administration with complete control over student records, academic configurations, and result publishing—all in one secure, streamlined platform.
    </p>

    {/* Optional: If you want to bring back a sleek feature list instead of stats */}
    <div className="mt-10 space-y-4">
        <div className="flex items-center gap-3 text-[#f5f1e7]/90">
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10">
                <span className="text-xs">✓</span>
            </div>
            <span className="text-sm font-medium">Seamless Student  Management</span>
        </div>
        <div className="flex items-center gap-3 text-[#f5f1e7]/90">
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10">
                <span className="text-xs">✓</span>
            </div>
            <span className="text-sm font-medium">Secure Result Processing & Publishing</span>
        </div>
        <div className="flex items-center gap-3 text-[#f5f1e7]/90">
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10">
                <span className="text-xs">✓</span>
            </div>
            <span className="text-sm font-medium">Complete Academic Configuration Control</span>
        </div>
    </div>
</div>

                {/* Desktop Footer area */}
                <div className="relative text-sm font-medium text-[#f5f1e7]/50 z-10 flex flex-col gap-1.5">
                    <p>© {new Date().getFullYear()} Campus Admin Portal</p>
                    <p>
                        Designed and developed by{" "}
                        <a
                            href="https://krionatech.com/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#f5f1e7]/80 hover:text-[#f5f1e7] hover:underline transition-all font-bold"
                        >
                            krionatech
                        </a>
                    </p>
                </div>
            </section>

            {/* Login form */}
            <section className="flex items-center justify-center bg-[#f5f1e7] px-6 py-12 relative overflow-hidden">
                
                {/* Mobile background accent */}
                <div className="absolute top-0 left-0 w-full h-64 bg-[#075e59]/5 blur-3xl -z-10 lg:hidden"></div>

                <div className="w-full max-w-md relative z-10">

                    {/* Mobile Logo (Increased size) */}
                    <div className="mb-6 flex items-center justify-center lg:hidden -ml-2">
                        <img 
                            src={logo.src} 
                            alt="Campus Logo" 
                            className="h-28 w-auto object-contain" 
                        />
                    </div>

                    <div className="rounded-[2rem] bg-white p-8 shadow-[0_20px_50px_-12px_rgba(7,94,89,0.15)] ring-1 ring-[#075e59]/5 sm:p-10">

                        <h2 className="text-3xl font-extrabold text-[#075e59] tracking-tight">
                            Welcome back
                        </h2>

                        <p className="mt-2 text-sm font-medium text-slate-500">
                            Sign in to your admin account.
                        </p>

                        <form
                            onSubmit={submit}
                            className="mt-8 space-y-5"
                            noValidate
                        >
                            {/* Email */}
                            <div>
                                <label
                                    htmlFor="email"
                                    className="text-sm font-bold text-slate-700"
                                >
                                    Email
                                </label>

                                <div className="relative mt-2">
                                    <Icon
                                        d="M3 7l9 6 9-6M5 5h14a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2z"
                                        className="absolute left-3.5 top-3.5 h-5 w-5 text-slate-400"
                                    />

                                    <input
                                        id="email"
                                        type="email"
                                        autoComplete="username"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="admin@college.edu"
                                        className={field}
                                        required
                                    />
                                </div>
                            </div>

                            {/* Password */}
                            <div>
                                <div className="flex items-center justify-between">
                                    <label
                                        htmlFor="password"
                                        className="text-sm font-bold text-slate-700"
                                    >
                                        Password
                                    </label>

                                    <a
                                        href="#"
                                        className="text-sm font-bold text-[#075e59] hover:text-[#054a46] hover:underline transition-all"
                                    >
                                        Forgot password?
                                    </a>
                                </div>

                                <div className="relative mt-2">
                                    <Icon
                                        d="M7 11V8a5 5 0 0110 0v3M6 11h12a1 1 0 011 1v7a1 1 0 01-1 1H6a1 1 0 01-1-1v-7a1 1 0 011-1z"
                                        className="absolute left-3.5 top-3.5 h-5 w-5 text-slate-400"
                                    />

                                    <input
                                        id="password"
                                        type={show ? "text" : "password"}
                                        autoComplete="current-password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        placeholder="Enter your password"
                                        className={`${field} pr-16`}
                                        required
                                    />

                                    <button
                                        type="button"
                                        onClick={() => setShow(!show)}
                                        className="absolute right-3 top-2.5 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-500 hover:bg-[#075e59]/5 hover:text-[#075e59] transition-colors"
                                    >
                                        {show ? "Hide" : "Show"}
                                    </button>
                                </div>
                            </div>

                            {/* Remember me */}
                            <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-600 hover:text-slate-800 transition-colors">
                                <input
                                    type="checkbox"
                                    checked={remember}
                                    onChange={(e) => setRemember(e.target.checked)}
                                    className="h-4 w-4 rounded border-slate-300 accent-[#075e59]"
                                />
                                Keep me signed in
                            </label>

                            {/* Error */}
                            {error && (
                                <p
                                    role="alert"
                                    className="rounded-xl bg-rose-50 border border-rose-100 px-4 py-3 text-sm font-medium text-rose-700"
                                >
                                    {error}
                                </p>
                            )}

                            {/* Submit */}
                            <button
                                type="submit"
                                disabled={loading}
                                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#075e59] py-3.5 text-sm font-bold text-[#f5f1e7] shadow-[0_8px_20px_-6px_rgba(7,94,89,0.5)] transition-all hover:bg-[#054a46] hover:shadow-[0_12px_25px_-6px_rgba(7,94,89,0.6)] hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0 disabled:hover:shadow-none"
                            >
                                {loading && (
                                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                                )}

                                {loading ? "Signing in..." : "Sign in"}
                            </button>
                        </form>
                    </div>

                    {/* Mobile Footer area */}
                    <div className="mt-8 flex flex-col items-center gap-2 text-sm font-medium text-slate-500">
                        <p>Need access? Contact the IT office.</p>
                        <p className="lg:hidden">
                            Designed and developed by{" "}
                            <a 
                                href="https://krionatech.com/" 
                                target="_blank" 
                                rel="noopener noreferrer" 
                                className="font-bold text-[#075e59] hover:text-[#054a46] hover:underline transition-all"
                            >
                                krionatech
                            </a>
                        </p>
                    </div>
                </div>
            </section>
        </div>
    );
}