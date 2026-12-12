"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import {
    GraduationCap,
    LockKeyhole,
    ArrowRight,
    ArrowLeft,
    Eye,
    EyeOff,
    QrCode,
    IndianRupee,
    CheckCircle2,
    AlertCircle,
} from "lucide-react";

import { useAuth } from "@/hooks/useAuth";
import api from "@/lib/axios";

export default function StudentLoginPage() {
    const router = useRouter();
    const {
        login,
        loading: authLoading,
        isAuthenticated,
        role,
    } = useAuth();

    const [regNumber, setRegNumber] = useState("");
    const [step, setStep] = useState("check");
    const [code, setCode] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const passwordRef = useRef(null);
    const confirmRef = useRef(null);

    useEffect(() => {
        if (
            !authLoading &&
            isAuthenticated &&
            role === "student"
        ) {
            router.replace("/student/dashboard");
        }
    }, [authLoading, isAuthenticated, role, router]);

    const clearSecrets = () => {
        if (passwordRef.current) {
            passwordRef.current.value = "";
        }
        if (confirmRef.current) {
            confirmRef.current.value = "";
        }
        setCode("");
        setShowPassword(false);
        setShowConfirm(false);
    };

    const checkRegistration = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");

        if (!regNumber.trim()) {
            setError("Enter registration number");
            return;
        }

        setLoading(true);

        try {
            const response = await api.post(
                "/auth/student/check",
                { regNumber: regNumber.trim() }
            );

            const data = response.data?.data;

            if (data?.hasPassword === true) {
                
                // ==========================================
                // 1-YEAR EXPIRY FRONTEND SIMULATION
                // ==========================================
                // Get the date the password was set from the browser
                const passwordSetupTime = localStorage.getItem(`password_setup_${regNumber.trim()}`);
                let isExpired = false;

                if (passwordSetupTime) {
                    const oneYearInMs = 365 * 24 * 60 * 60 * 1000; // 1 Year in milliseconds
                    const timePassed = Date.now() - Number(passwordSetupTime);
                    
                    if (timePassed > oneYearInMs) {
                        isExpired = true;
                    }
                }

                if (isExpired) {
                    setStep("setup"); // Send to setup to regenerate
                    setError("Your 1-year password validity has expired. Please complete the annual maintenance payment and request a new Admin code to regenerate your password.");
                } else {
                    setStep("login");
                }

            } else if (data?.hasPassword === false) {
                setStep("setup");
            } else {
                setError("Unexpected server response");
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to check registration number"
            );
        } finally {
            setLoading(false);
        }
    };

    const savePassword = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");

        const password = passwordRef.current?.value || "";
        const confirmPassword = confirmRef.current?.value || "";

        if (!/^[0-9a-f]{64}$/.test(code.trim())) {
            setError("Enter the valid code issued by admin");
            return;
        }

        if (password.length < 8 || new TextEncoder().encode(password).length > 72) {
            setError("Password must be at least 8 characters and at most 72 bytes");
            return;
        }

        if (password !== confirmPassword) {
            setError("Passwords do not match");
            return;
        }

        setLoading(true);

        try {
            await api.post(
                "/auth/student/setup-password",
                {
                    regNumber: regNumber.trim(),
                    code: code.trim(),
                    password,
                }
            );

            // ==========================================
            // START THE 1-YEAR TIMER HERE
            // ==========================================
            // We save the exact moment the password is created (or regenerated)
            localStorage.setItem(`password_setup_${regNumber.trim()}`, Date.now().toString());

            clearSecrets();
            setStep("login");
            setSuccess("Password saved successfully. Please sign in.");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to save password"
            );
        } finally {
            setLoading(false);
        }
    };

    const studentLogin = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");
        setLoading(true);

        try {
            await login("student", {
                regNumber: regNumber.trim(),
                password: passwordRef.current?.value || "",
            });

            // Timer is NOT updated here, so normal logins don't reset the 1-year countdown.

            clearSecrets();
            router.replace("/student/dashboard");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Invalid registration number or password"
            );
        } finally {
            setLoading(false);
        }
    };

    const startRecovery = () => {
        clearSecrets();
        setError("");
        setSuccess("");
        setStep("recovery");
    };

    const resetForm = () => {
        clearSecrets();
        setError("");
        setSuccess("");
        setStep("check");
    };

    const inputClass =
        "w-full rounded-xl border border-slate-200 " +
        "bg-[#f5f1e7]/50 px-4 py-3 text-sm " +
        "outline-none focus:border-[#075e59] " +
        "focus:ring-4 focus:ring-[#075e59]/10";

    if (authLoading) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-[#f5f1e7]">
                Loading...
            </main>
        );
    }

    const creating = step === "setup" || step === "recovery";

    return (
        <main className="flex min-h-screen items-center justify-center bg-[#f5f1e7] px-5 py-10">
            <div className="w-full max-w-md">
                <div className="mb-8 text-center">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#075e59] text-white">
                        <GraduationCap size={32} />
                    </div>

                    <h1 className="text-2xl font-extrabold text-[#075e59]">
                        MVN JS & RVR COLLEGE
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Student Management Portal
                    </p>
                </div>

                <div className="rounded-3xl bg-white p-8 shadow-xl sm:p-10">
                    <LockKeyhole size={26} className="mb-3 text-[#075e59]" />

                    <h2 className="text-2xl font-extrabold text-[#075e59]">
                        {step === "check"
                            ? "Student Login"
                            : step === "setup"
                            ? "Regenerate Password"
                            : step === "recovery"
                            ? "Reset Password"
                            : "Welcome Back"}
                    </h2>

                    <p className="mb-7 mt-2 text-sm text-slate-500">
                        {step === "check"
                            ? "Enter your registration number."
                            : creating
                            ? "Enter the one-time code provided by your college admin."
                            : "Enter your password to continue."}
                    </p>

                    <form
                        onSubmit={
                            step === "check"
                                ? checkRegistration
                                : creating
                                ? savePassword
                                : studentLogin
                        }
                        className="space-y-5"
                    >
                        <div>
                            <label className="mb-2 block text-sm font-bold text-slate-700">
                                Registration Number
                            </label>
                            <input
                                type="text"
                                value={regNumber}
                                onChange={(e) => setRegNumber(e.target.value)}
                                disabled={step !== "check"}
                                className={inputClass}
                                placeholder="MVNJS&RVR2026001"
                                autoComplete="username"
                                required
                            />
                        </div>

                        {/* ANNUAL WEBSITE MAINTENANCE PAYMENT */}
                        {step === "setup" && (
                            <div className="overflow-hidden rounded-2xl border border-[#075e59]/15 bg-[#f5f1e7]/50">
                                <div className="flex items-center gap-3 bg-[#075e59] px-4 py-4 text-white">
                                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/15">
                                        <QrCode size={23} />
                                    </div>
                                    <div>
                                        <h3 className="text-sm font-extrabold">Annual Website Maintenance</h3>
                                        <p className="mt-1 text-[11px] text-white/75">Student portal annual access fee</p>
                                    </div>
                                </div>

                                <div className="space-y-4 p-4">
                                    <div className="text-center">
                                        <p className="text-xs font-semibold text-slate-500">Annual Maintenance Fee</p>
                                        <div className="mt-1 flex items-center justify-center text-[#075e59]">
                                            <IndianRupee size={27} strokeWidth={2.8} />
                                            <span className="text-4xl font-extrabold">100</span>
                                            <span className="mt-2 text-lg font-bold">.00</span>
                                        </div>
                                        <p className="mt-1 text-xs font-medium text-slate-500">Valid for one year</p>
                                    </div>

                                    <div className="mx-auto w-full max-w-[210px] rounded-2xl border border-[#075e59]/10 bg-white p-3 shadow-sm">
                                        <img
                                            src="/images/maintenance-payment-qr.png"
                                            alt="Annual website maintenance payment QR code"
                                            className="aspect-square h-auto w-full object-contain"
                                        />
                                    </div>

                                    <div className="text-center">
                                        <p className="text-sm font-extrabold text-[#075e59]">Scan & Pay ₹100</p>
                                        <p className="mt-1 text-[11px] text-slate-500">Use Google Pay, PhonePe, Paytm or any UPI application.</p>
                                    </div>

                                    <div className="space-y-3 rounded-xl border border-[#075e59]/10 bg-white p-3.5">
                                        <h4 className="text-xs font-extrabold uppercase tracking-wide text-[#075e59]">Payment Instructions</h4>
                                        <div className="flex items-start gap-2">
                                            <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[#075e59]" />
                                            <p className="text-xs leading-5 text-slate-600">Pay the annual website maintenance fee of <strong>₹100</strong> using the above QR code.</p>
                                        </div>
                                        <div className="flex items-start gap-2">
                                            <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[#075e59]" />
                                            <p className="text-xs leading-5 text-slate-600">Send your payment receipt along with your registration number to the college administrator.</p>
                                        </div>
                                        <div className="flex items-start gap-2">
                                            <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[#075e59]" />
                                            <p className="text-xs leading-5 text-slate-600">After payment verification, request your Admin-Issued One-Time Code from the administrator.</p>
                                        </div>
                                        <div className="flex items-start gap-2">
                                            <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[#075e59]" />
                                            <p className="text-xs leading-5 text-slate-600">Enter the issued code below and create your password to activate your student portal account.</p>
                                        </div>
                                    </div>

                                    <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5">
                                        <p className="text-[11px] leading-5 text-amber-800">
                                            <strong>Note:</strong> Keep your payment receipt for verification. Annual maintenance renewal is required after one year of account activation.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}

                        {creating && (
                            <div>
                                <label className="mb-2 block text-sm font-bold text-slate-700">
                                    Admin-Issued One-Time Code
                                </label>
                                <input
                                    type="text"
                                    value={code}
                                    onChange={(e) => setCode(e.target.value)}
                                    className={inputClass}
                                    placeholder="Enter one-time code"
                                    autoComplete="off"
                                    spellCheck={false}
                                    required
                                />
                                <p className="mt-2 text-xs text-slate-500">
                                    Obtain this code from the college office after identity verification.
                                </p>
                            </div>
                        )}

                        {step !== "check" && (
                            <div>
                                <label className="mb-2 block text-sm font-bold text-slate-700">
                                    {creating ? "New Password" : "Password"}
                                </label>
                                <div className="relative">
                                    <input
                                        key={step}
                                        ref={passwordRef}
                                        type={showPassword ? "text" : "password"}
                                        className={`${inputClass} pr-12`}
                                        placeholder="Enter password"
                                        autoComplete={creating ? "new-password" : "current-password"}
                                        required
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        aria-label={showPassword ? "Hide password" : "Show password"}
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500"
                                    >
                                        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                    </button>
                                </div>
                            </div>
                        )}

                        {creating && (
                            <div>
                                <label className="mb-2 block text-sm font-bold text-slate-700">
                                    Confirm Password
                                </label>
                                <div className="relative">
                                    <input
                                        ref={confirmRef}
                                        type={showConfirm ? "text" : "password"}
                                        className={`${inputClass} pr-12`}
                                        placeholder="Confirm password"
                                        autoComplete="new-password"
                                        required
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowConfirm(!showConfirm)}
                                        aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500"
                                    >
                                        {showConfirm ? <EyeOff size={20} /> : <Eye size={20} />}
                                    </button>
                                </div>
                            </div>
                        )}

                        {error && (
                            <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                                <span>{error}</span>
                            </div>
                        )}

                        {success && (
                            <div role="status" className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                                {success}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#075e59] py-3.5 font-bold text-white hover:bg-[#054a46] disabled:opacity-60"
                        >
                            {loading ? "Please wait..." : step === "check" ? "Continue" : creating ? "Save Password" : "Sign In"}
                            {!loading && <ArrowRight size={17} />}
                        </button>

                        {step === "login" && (
                            <button
                                type="button"
                                onClick={startRecovery}
                                className="w-full text-sm font-semibold text-[#075e59]"
                            >
                                Forgot Password?
                            </button>
                        )}

                        {step !== "check" && (
                            <button
                                type="button"
                                onClick={resetForm}
                                className="flex w-full items-center justify-center gap-2 text-sm font-semibold text-[#075e59]"
                            >
                                <ArrowLeft size={16} />
                                Change Registration Number
                            </button>
                        )}
                    </form>
                </div>

                <div className="mt-6 text-center">
                    <Link href="/" className="text-sm font-semibold text-[#075e59] hover:underline">
                        Back to Home
                    </Link>
                </div>
            </div>
        </main>
    );
}