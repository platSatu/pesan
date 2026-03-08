"use client";

import { useState, useEffect } from "react";
import Swal from "sweetalert2";

const API_BASE = "http://localhost:7070";

export default function DataUser({
  name,
  onNameChange,
  nameError,
  email,
  onEmailChange,
  emailError,
  phone,
  onPhoneChange,
  phoneError,
}) {
  const [localErrors, setLocalErrors] = useState({
    name: "",
    email: "",
    phone: "",
  });

  const [isVerifying, setIsVerifying] = useState(false);
  const [isVerificationSectionVisible, setIsVerificationSectionVisible] = useState(false);
  const [verificationCode, setVerificationCode] = useState(["", "", "", "", "", ""]);
  const [countdown, setCountdown] = useState(0);
  const [isVerified, setIsVerified] = useState(false);
  const [verificationError, setVerificationError] = useState("");

  // Validasi Nama (Hanya huruf dan spasi)
  const handleNameChange = (e) => {
    const value = e.target.value;
    const regex = /^[a-zA-Z\s]*$/;
    
    if (!regex.test(value)) {
      setLocalErrors((prev) => ({
        ...prev,
        name: "Nama hanya boleh berisi huruf dan spasi.",
      }));
    } else {
      setLocalErrors((prev) => ({ ...prev, name: "" }));
    }
    onNameChange(e);
  };

  // Validasi Email (Format email + catatan)
  const handleEmailChange = (e) => {
    const value = e.target.value;
    const regex = /^[^\s@]+@[^\s@]+\.[^\s  @]+$/;
    
    if (!regex.test(value)) {
      setLocalErrors((prev) => ({
        ...prev,
        email: "Format email tidak valid.",
      }));
    } else {
      setLocalErrors((prev) => ({ ...prev, email: "" }));
    }
    onEmailChange(e);
  };

  // Validasi No Handphone (Angka 10-14 digit)
  const handlePhoneChange = (e) => {
    const value = e.target.value;
    const regex = /^\d*$/;
    
    if (!regex.test(value)) {
      return;
    }

    if (value.length < 10) {
      setLocalErrors((prev) => ({
        ...prev,
        phone: "Nomor handphone minimal 10 digit.",
      }));
    } else if (value.length > 14) {
      setLocalErrors((prev) => ({
        ...prev,
        phone: "Nomor handphone maksimal 14 digit.",
      }));
    } else {
      setLocalErrors((prev) => ({ ...prev, phone: "" }));
    }
    onPhoneChange(e);
  };

  // Handle tombol Cek
  const handleCekEmail = async () => {
    if (!email) {
      setLocalErrors((prev) => ({
        ...prev,
        email: "Masukkan email terlebih dahulu.",
      }));
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s  @]+$/.test(email)) {
      setLocalErrors((prev) => ({
        ...prev,
        email: "Format email tidak valid.",
      }));
      return;
    }

    setIsVerifying(true);
    setIsVerificationSectionVisible(true);
    setCountdown(60);
    setVerificationError("");
    setVerificationCode(["", "", "", "", "", ""]);
    setIsVerified(false);

    try {
      const response = await fetch(`${API_BASE}/otp/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();
      if (!data.success) {
        setVerificationError(data.message);
        setIsVerifying(false);
        return;
      }

      Swal.fire({
        icon: "success",
        title: "Kode Verifikasi Dikirim!",
        text: "Cek email Anda untuk kode verifikasi.",
        timer: 3000,
        showConfirmButton: false,
      });
    } catch (error) {
      setVerificationError("Gagal mengirim kode verifikasi.");
      setIsVerifying(false);
    }
  };

  // ✅ PERBAIKAN: Fungsi verifikasi OTP dengan pengecekan expired
  const handleVerifyOTP = async (codeArray) => {
    const code = codeArray.join("");
    
    if (code.length !== 6) {
      setVerificationError("Masukkan 6 digit kode verifikasi.");
      return;
    }

    try {
      const response = await fetch(`${API_BASE}/otp/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp: code }),
      });

      const data = await response.json();
      
      if (!data.success) {
        // ✅ Deteksi berbagai jenis error dari backend
        const message = data.message || "";
        
        // Cek apakah expired
        if (
          message.toLowerCase().includes("expired") ||
          message.toLowerCase().includes("kadaluarsa") ||
          message.toLowerCase().includes("time out") ||
          data.code === "EXPIRED" ||
          data.code === "OTP_EXPIRED"
        ) {
          setVerificationError("⏰ Kode verifikasi sudah kadaluarsa. Silakan kirim ulang.");
          setVerificationCode(["", "", "", "", "", ""]);
          setIsVerifying(false);
          return;
        }
        
        // Cek apakah kode tidak dikenal
        if (
          message.toLowerCase().includes("not found") ||
          message.toLowerCase().includes("tidak dikenal") ||
          message.toLowerCase().includes("invalid") ||
          data.code === "INVALID" ||
          data.code === "NOT_FOUND"
        ) {
          setVerificationError("❌ Kode verifikasi tidak dikenal. Silakan cek kembali.");
          setVerificationCode(["", "", "", "", "", ""]);
          return;
        }
        
        // OTP SALAH: Reset kode dan tampilkan error
        setVerificationError(data.message || "Kode verifikasi salah.");
        setVerificationCode(["", "", "", "", "", ""]);
        return;
      }

      // ✅ OTP BENAR: Set verified dan sembunyikan section OTP
      setIsVerified(true);
      setIsVerificationSectionVisible(false);
      setVerificationError("");
      
      Swal.fire({
        icon: "success",
        title: "Email Terverifikasi!",
        text: "Status berhasil diupdate menjadi active.",
        timer: 3000,
        showConfirmButton: false,
      });
    } catch (error) {
      setVerificationError("Gagal memverifikasi kode.");
    }
  };

  // Handle tombol Resend
  const handleResend = async () => {
    setCountdown(60);
    setVerificationCode(["", "", "", "", "", ""]);
    setVerificationError("");
    setIsVerifying(true);

    try {
      const response = await fetch(`${API_BASE}/otp/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();
      if (!data.success) {
        setVerificationError(data.message);
        setIsVerifying(false);
        return;
      }

      Swal.fire({
        icon: "success",
        title: "Kode Verifikasi Dikirim Ulang!",
        text: "Cek email Anda untuk kode verifikasi baru.",
        timer: 3000,
        showConfirmButton: false,
      });
    } catch (error) {
      setVerificationError("Gagal mengirim kode verifikasi ulang.");
      setIsVerifying(false);
    }
  };

  // Countdown Timer
  useEffect(() => {
    let timer;
    if (countdown > 0 && isVerifying) {
      timer = setInterval(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
    } else if (countdown === 0 && isVerifying) {
      setIsVerifying(false);
    }
    return () => clearInterval(timer);
  }, [countdown, isVerifying]);

  // ✅ PERBAIKAN: Panggil handleVerifyOTP dengan argumen 'newCode'
  const handleOTPChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;

    const newCode = [...verificationCode];
    newCode[index] = value;
    setVerificationCode(newCode);

    // Auto-focus ke input berikutnya
    if (value && index < 5) {
      const nextInput = document.getElementById(`otp-input-${index + 1}`);
      if (nextInput) nextInput.focus();
    }

    // ✅ Auto-verify saat semua 6 digit terisi
    if (newCode.every((digit) => digit !== "")) {
      handleVerifyOTP(newCode);
    }
  };

  // Handle paste OTP
  const handlePaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text").slice(0, 6);
    if (/^\d+$/.test(pastedData)) {
      const newCode = [...verificationCode];
      for (let i = 0; i < 6; i++) {
        newCode[i] = pastedData[i] || "";
      }
      setVerificationCode(newCode);
      
      // ✅ Auto-verify saat paste 6 digit
      if (newCode.every((digit) => digit !== "")) {
        handleVerifyOTP(newCode);
      }
    }
  };

  // Handle backspace
  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !verificationCode[index] && index > 0) {
      const prevInput = document.getElementById(`otp-input-${index - 1}`);
      if (prevInput) prevInput.focus();
    }
  };

  // Cek apakah user sudah mulai memasukkan kode
  const hasStartedVerifying = verificationCode.some((digit) => digit !== "");

  return (
    <div className="lg:col-span-12">
      <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <h3 className="mb-4 text-lg font-semibold text-black dark:text-white">
          Data Pemesan
        </h3>

        <div className="flex flex-col gap-4">
          {/* 1️⃣ Input Nama */}
          <div>
            <label className="mb-2 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Nama Lengkap
            </label>
            <input
              type="text"
              value={name}
              onChange={isVerified ? undefined : handleNameChange}
              readOnly={isVerified}
              placeholder="Masukkan nama lengkap"
              className={`w-full rounded-lg border border-zinc-300 bg-white px-4 py-2 text-black focus:border-black focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white ${
                isVerified ? "cursor-not-allowed bg-zinc-100 dark:bg-zinc-900" : ""
              }`}
            />
            {localErrors.name && (
              <p className="mt-1 text-sm text-red-500">{localErrors.name}</p>
            )}
            {nameError && (
              <p className="mt-1 text-sm text-red-500">{nameError}</p>
            )}
          </div>

          {/* 2️⃣ Input Handphone */}
          <div>
            <label className="mb-2 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              No Handphone
            </label>
            <input
              type="tel"
              value={phone}
              onChange={isVerified ? undefined : handlePhoneChange}
              readOnly={isVerified}
              placeholder="081234567890"
              maxLength={14}
              className={`w-full rounded-lg border border-zinc-300 bg-white px-4 py-2 text-black focus:border-black focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white ${
                isVerified ? "cursor-not-allowed bg-zinc-100 dark:bg-zinc-900" : ""
              }`}
            />
            {localErrors.phone && (
              <p className="mt-1 text-sm text-red-500">{localErrors.phone}</p>
            )}
            {phoneError && (
              <p className="mt-1 text-sm text-red-500">{phoneError}</p>
            )}
          </div>

          {/* 3️⃣ Input Email */}
          <div>
            <label className="mb-2 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Email
            </label>
            <div className="flex gap-2">
              <input
                type="email"
                value={email}
                onChange={isVerified ? undefined : handleEmailChange}
                readOnly={isVerified || isVerifying}
                placeholder="contoh@email.com"
                className={`w-full rounded-lg border border-zinc-300 bg-white px-4 py-2 text-black focus:border-black focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white ${
                  isVerified || isVerifying ? "cursor-not-allowed bg-zinc-100 dark:bg-zinc-900" : ""
                }`}
              />
              <button
                type="button"
                onClick={handleCekEmail}
                disabled={isVerified || isVerifying}
                className="rounded-lg bg-black px-4 py-2 text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
              >
                {isVerified ? "Terverifikasi" : isVerifying ? `Cek (${countdown}s)` : "Cek"}
              </button>
            </div>
            <p className="mt-1 text-sm text-red-500 dark:text-red-400">
              ** Pastikan Email Anda Aktif **
            </p>
            {localErrors.email && (
              <p className="mt-1 text-sm text-red-500">{localErrors.email}</p>
            )}
            {emailError && (
              <p className="mt-1 text-sm text-red-500">{emailError}</p>
            )}
          </div>

          {/* 4️⃣ Input OTP Verifikasi */}
          {isVerificationSectionVisible && !isVerified && (
            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-700 dark:bg-zinc-800">
              <p className="mb-2 text-sm font-medium text-zinc-700 dark:text-zinc-300">
                Masukkan Kode Verifikasi
              </p>
              <div className="flex gap-2">
                {verificationCode.map((digit, index) => (
                  <input
                    key={index}
                    id={`otp-input-${index}`}
                    type="text"
                    value={digit}
                    onChange={(e) => handleOTPChange(index, e.target.value)}
                    onPaste={handlePaste}
                    onKeyDown={(e) => handleKeyDown(index, e)}
                    maxLength={1}
                    className="w-12 rounded-lg border border-zinc-300 bg-white px-2 py-2 text-center text-lg text-black focus:border-black focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                  />
                ))}
              </div>
                           {verificationError && (
                <p className="mt-2 text-sm text-red-500">{verificationError}</p>
              )}

              {/* Button Resend - Muncul setelah 60 detik habis DAN user belum input kode */}
              {countdown === 0 && !hasStartedVerifying && (
                <button
                  type="button"
                  onClick={handleResend}
                  className="mt-3 w-full rounded-lg bg-yellow-400 py-2 text-black transition-colors hover:bg-yellow-500 dark:bg-yellow-500 dark:text-black dark:hover:bg-yellow-600"
                >
                  Kirim Ulang Kode
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}