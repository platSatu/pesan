"use client";

import { useState, useEffect } from "react";
import Swal from "sweetalert2";
import Quantity from "./components/Quantity";
import Total from "./components/Total";
import Voucher from "./components/Voucher";
import DataUser from "./components/DataUser";
import SyaratDanKetentuan from "./components/syaratdanketentuan";
import Footer from "./components/Footer";

// Konfigurasi Endpoint Backend
const API_BASE = "http://localhost:7070";

// Header Image URL (Ganti dengan URL gambar header Anda)
const HEADER_IMAGE = "https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&q=80&w=1200";

export default function CheckoutPage() {
  // --- State Management ---
  const [jenisQuantities, setJenisQuantities] = useState([]);
  const [categories, setCategories] = useState([]);
  const [fees, setFees] = useState([]);
  const [cart, setCart] = useState({});
  const [totalTicketPrice, setTotalTicketPrice] = useState(0);
  const [totalFee, setTotalFee] = useState(0);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [loadingCategories, setLoadingCategories] = useState(false);

  // State untuk Jenis Tiket (Dipakai untuk filter kategori)
  const [selectedJenisQuantity, setSelectedJenisQuantity] = useState("");

  // Voucher States
  const [voucherCode, setVoucherCode] = useState("");
  const [voucherData, setVoucherData] = useState(null);
  const [voucherDiscount, setVoucherDiscount] = useState(0);
  const [voucherError, setVoucherError] = useState("");
  const [checkingVoucher, setCheckingVoucher] = useState(false);

  // Payment & Auth States
  const [pollingInterval, setPollingInterval] = useState(null);
  const [dokuScriptLoaded, setDokuScriptLoaded] = useState(false);

  // Data User States
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [nameError, setNameError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [phoneError, setPhoneError] = useState("");

  const [mandatoryChecked, setMandatoryChecked] = useState(false);
  const [nonMandatoryChecked, setNonMandatoryChecked] = useState(false);
  const [mandatoryError, setMandatoryError] = useState("");

  const handleMandatoryChange = (e) => {
    setMandatoryChecked(e.target.checked);
    if (e.target.checked) {
      setMandatoryError("");
    }
  };

  const handleNonMandatoryChange = (e) => {
    setNonMandatoryChecked(e.target.checked);
  };

  // --- Effects ---

  // 1. Load Doku Script
  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://sandbox.doku.com/jokul-checkout-js/v1/jokul-checkout-1.0.0.js";
    script.async = true;
    script.onload = () => setDokuScriptLoaded(true);
    script.onerror = () => {
      setErrorMessage("Gagal memuat script pembayaran Doku.");
    };
    document.head.appendChild(script);
    return () => {
      if (document.head.contains(script)) {
        document.head.removeChild(script);
      }
    };
  }, []);

  // 2. Fetch Jenis Quantities
  useEffect(() => {
    const fetchJenis = async () => {
      try {
        const res = await fetch(`${API_BASE}/public/ticket-jenis-quantities`, {
          credentials: "include",
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const processed = Array.isArray(data.data)
          ? data.data.map((item) => ({
              ...item,
              id: String(item.id),
              price: parseFloat(item.price) || 0,
            }))
          : [];
        setJenisQuantities(processed);
      } catch (error) {
        setErrorMessage(`Gagal memuat jenis: ${error.message}`);
      }
    };
    fetchJenis();
  }, []);

  // 3. Fetch Fees
  useEffect(() => {
    const fetchFees = async () => {
      try {
        const res = await fetch(`${API_BASE}/public/ticket-fees`, {
          credentials: "include",
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const processed = Array.isArray(data.data)
          ? data.data.map((fee) => ({
              ...fee,
              id: String(fee.id),
              nominal: parseFloat(fee.nominal) || 0,
              jenis_fee: fee.jenis_fee || "flat",
            }))
          : [];
        setFees(processed);
      } catch (error) {
        setErrorMessage(`Gagal memuat fees: ${error.message}`);
      }
    };
    fetchFees();
  }, []);

  // 4. Fetch Categories based on Jenis
  useEffect(() => {
    if (!selectedJenisQuantity) {
      setCategories([]);
      return;
    }

    const fetchCategories = async () => {
      setLoadingCategories(true);
      try {
        const res = await fetch(`${API_BASE}/public/ticket-kategoris`, {
          credentials: "include",
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const processed = Array.isArray(data.data)
          ? data.data
              .filter((cat) => String(cat.jenis_quantity_id) === String(selectedJenisQuantity))
              .map((cat) => ({
                ...cat,
                id: String(cat.id),
                harga: parseFloat(cat.harga) || 0,
                sisa: parseInt(cat.sisa) || 0,
                min_quantity: parseInt(cat.min_quantity) || 1,
                max_quantity: parseInt(cat.max_quantity) || 10,
                fee_id: String(cat.fee_id),
              }))
          : [];
        setCategories(processed);
      } catch (error) {
        setErrorMessage(`Gagal memuat kategori: ${error.message}`);
      } finally {
        setLoadingCategories(false);
      }
    };

    fetchCategories();
  }, [selectedJenisQuantity]);

  // 5. Calculate Totals
  useEffect(() => {
    let newTotalTicketPrice = 0;
    let newTotalFee = 0;

    Object.entries(cart).forEach(([catId, qty]) => {
      const category = categories.find((c) => c.id === catId);
      if (category && qty > 0) {
        newTotalTicketPrice += qty * category.harga;
        const fee = fees.find((f) => f.id === category.fee_id);
        if (fee) {
          if (fee.jenis_fee === "persentase") {
            newTotalFee += qty * (category.harga * (fee.nominal / 100));
          } else {
            newTotalFee += qty * fee.nominal;
          }
        }
      }
    });

    // Hitung diskon voucher
    let discount = 0;
    if (voucherData) {
      const subtotal = newTotalTicketPrice + newTotalFee;
      if (voucherData.persentase > 0) {
        discount = subtotal * (voucherData.persentase / 100);
      } else if (voucherData.harga_flat > 0) {
        discount = voucherData.harga_flat;
      }
    }

    setTotalTicketPrice(newTotalTicketPrice);
    setTotalFee(newTotalFee);
    setVoucherDiscount(discount);
    setTotal(newTotalTicketPrice + newTotalFee - discount);
  }, [cart, categories, fees, voucherData]);

  // --- Functions ---

  // Update Quantity
  const updateQuantity = (catId, qty) => {
    const category = categories.find((c) => c.id === catId);
    if (!category) return;

    const minQty = category.min_quantity;
    const maxQty = category.max_quantity;
    const validQty = Math.max(minQty, Math.min(qty, maxQty));

    if (qty > maxQty) {
      setErrorMessage(`Maksimal ${maxQty} untuk ${category.nama}.`);
      setTimeout(() => setErrorMessage(""), 3000);
    } else if (qty < minQty && qty > 0) {
      setErrorMessage(`Minimal ${minQty} untuk ${category.nama}.`);
      setTimeout(() => setErrorMessage(""), 3000);
    } else {
      setErrorMessage("");
    }

    setCart((prev) => ({ ...prev, [catId]: validQty }));
  };

  // Change Jenis Quantity
  const changeJenis = (newJenis) => {
    setSelectedJenisQuantity(newJenis);
    setCart({});
    setTotalTicketPrice(0);
    setTotalFee(0);
    setTotal(0);
    setVoucherCode("");
    setVoucherData(null);
    setVoucherDiscount(0);
    setVoucherError("");
  };

  // Check Voucher
  const checkVoucher = async () => {
    if (!voucherCode.trim()) {
      setVoucherError("Masukkan kode voucher.");
      return;
    }

    setCheckingVoucher(true);
    setVoucherError("");
    setVoucherData(null);
    setVoucherDiscount(0);

    try {
      const response = await fetch(`${API_BASE}/ticket-vouchers/check/${voucherCode}`, {
        credentials: "include",
      });
      if (!response.ok) {
        const text = await response.text();
        let errorMsg = `HTTP ${response.status}: ${response.statusText}`;
        try {
          const result = JSON.parse(text);
          errorMsg = result.error || result.message || errorMsg;
        } catch {
          errorMsg = text || errorMsg;
        }
        throw new Error(errorMsg);
      }
      const result = await response.json();

      if (result.success) {
        setVoucherData(result.data);
        setVoucherError("");
        Swal.fire({
          icon: "success",
          title: "Voucher Valid!",
          text: "Diskon voucher telah diterapkan.",
          timer: 3000,
          showConfirmButton: false,
        });
      } else {
        setVoucherError(result.error || result.message || "Voucher tidak valid.");
        Swal.fire({
          icon: "error",
          title: "Voucher Tidak Valid",
          text: result.error || result.message || "Voucher tidak valid.",
        });
      }
    } catch (error) {
      setVoucherError(`Terjadi kesalahan: ${error.message}`);
      Swal.fire({
        icon: "error",
        title: "Error",
        text: `Terjadi kesalahan saat mengecek voucher: ${error.message}`,
      });
    } finally {
      setCheckingVoucher(false);
    }
  };

  // Polling Status
  const startPolling = (orderId) => {
    const interval = setInterval(async () => {
      try {
        const response = await fetch(`${API_BASE}/ticket-purchases/status/${orderId}`, {
          credentials: "include",
        });
        const data = await response.json();
        if (data.status === "paid") {
          clearInterval(interval);
          setPollingInterval(null);
          if (window.opener) window.close();
          Swal.fire({
            icon: "success",
            title: "Pembayaran Berhasil!",
            text: "Terima kasih atas pembelian Anda.",
            timer: 3000,
            showConfirmButton: false,
          }).then(() => {
            window.location.href = "";
          });
        } else if (data.status === "failed") {
          clearInterval(interval);
          setPollingInterval(null);
          Swal.fire({
            icon: "error",
            title: "Pembayaran Gagal",
            text: "Silakan coba lagi.",
          });
        }
      } catch (error) {
        console.error("Polling error:", error);
      }
    }, 5000);
    setPollingInterval(interval);
  };

  // Submit Purchase
  const onSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage("");

    // Validasi Data User
    if (!name) {
      setNameError("Nama tidak boleh kosong.");
      return;
    }
    if (!email) {
      setEmailError("Email tidak boleh kosong.");
      return;
    }
    if (!phone) {
      setPhoneError("Nomor handphone tidak boleh kosong.");
      return;
    }

    const items = Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([catId, qty]) => {
        const category = categories.find((c) => c.id === catId);
        const fee = fees.find((f) => f.id === category?.fee_id);
        let feeAmount = 0;
        if (fee) {
          if (fee.jenis_fee === "persentase") {
            feeAmount = qty * (category.harga * (fee.nominal / 100));
          } else {
            feeAmount = qty * fee.nominal;
          }
        }
        return {
          ticket_kategori_id: catId,
          quantity: qty,
          fee_id: category?.fee_id || "",
          fee_amount: feeAmount,
        };
      });

    if (items.length === 0) {
      setErrorMessage("Pilih setidaknya satu kategori tiket.");
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch(`${API_BASE}/ticket-purchases`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ticket_jenis_id: selectedJenisQuantity,
          items,
          voucher_code: voucherData ? voucherCode : null,
          user_name: name,
          user_email: email,
          user_phone: phone,
        }),
      });

      if (!response.ok) {
        const text = await response.text();
        let errorMsg = `HTTP ${response.status}: ${response.statusText}`;
        try {
          const result = JSON.parse(text);
          errorMsg = result.message || result.error || errorMsg;
        } catch {
          errorMsg = text || errorMsg;
        }
        throw new Error(errorMsg);
      }

      const text = await response.text();
      if (!text || text.trim() === "") {
        throw new Error("Response kosong dari server.");
      }

      let result;
      try {
        result = JSON.parse(text);
      } catch (parseError) {
        throw new Error("Response dari server tidak valid.");
      }

      const paymentUrlFromBackend = result.payment_url || (result.doku && result.doku.payment_url);
      if (!paymentUrlFromBackend) {
        setErrorMessage("Pembelian gagal. URL pembayaran tidak ditemukan.");
        Swal.fire({
          icon: "error",
          title: "Pembelian Gagal",
          text: "Pembelian gagal. URL pembayaran tidak ditemukan.",
        });
        return;
      }

      // Reset state
      setCart({});
      setSelectedJenisQuantity("");
      setTotalTicketPrice(0);
      setTotalFee(0);
      setTotal(0);
      setVoucherCode("");
      setVoucherData(null);
      setVoucherDiscount(0);
      setVoucherError("");
      setName("");
      setEmail("");
      setPhone("");
      setNameError("");
      setEmailError("");
      setPhoneError("");

      // Load Doku
      if (window.loadJokulCheckout) {
        window.loadJokulCheckout(paymentUrlFromBackend);
        if (result.order_id) {
          startPolling(result.order_id);
        }
      } else {
        window.location.href = paymentUrlFromBackend;
      }
    } catch (error) {
      setErrorMessage(`Terjadi kesalahan: ${error.message}`);
      Swal.fire({
        icon: "error",
        title: "Terjadi Kesalahan",
        text: `Terjadi kesalahan: ${error.message}`,
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Cleanup Polling
  useEffect(() => {
    return () => {
      if (pollingInterval) {
        clearInterval(pollingInterval);
      }
    };
  }, [pollingInterval]);

  // Format Currency
  const formatRupiah = (number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(number);
  };

  // Set default jenis on mount
    // Set default jenis on mount
  useEffect(() => {
    if (jenisQuantities.length > 0 && !selectedJenisQuantity) {
      setSelectedJenisQuantity(jenisQuantities[0].id);
    }
  }, [jenisQuantities, selectedJenisQuantity]);

  return (
    // ✅ 1. Tambahkan flex-col pada container utama
    <div className="flex min-h-screen flex-col bg-zinc-50 font-sans dark:bg-black">
      
      
      <main className="flex w-full max-w-7xl flex-col items-center justify-center py-16 px-4 sm:px-16 flex-grow">
        
        {/* Header Image */}
        <div className="mb-12 w-full overflow-hidden rounded-xl shadow-lg">
          <img
            src={HEADER_IMAGE}
            alt="Header"
            className="h-48 w-full object-cover sm:h-64"
          />
        </div>

        <div className="grid w-full grid-cols-1 gap-12 lg:grid-cols-12">
          
          {/* Kolom Kiri: Data User & Ticket Categories (8 Columns) */}
          <div className="lg:col-span-8">
            
            {/* Data User Component */}
            <div className="mb-8">
              <DataUser
                name={name}
                onNameChange={(e) => setName(e.target.value)}
                nameError={nameError}
                email={email}
                onEmailChange={(e) => setEmail(e.target.value)}
                emailError={emailError}
                phone={phone}
                onPhoneChange={(e) => setPhone(e.target.value)}
                phoneError={phoneError}
              />
            </div>

            {/* Ticket Categories (Tanpa Dropdown Jenis) */}
            <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <h3 className="mb-4 text-lg font-semibold text-black dark:text-white">
                Pilih Category e-ticket
              </h3>
              
              {loadingCategories ? (
                <p className="text-zinc-500">Memuat kategori...</p>
              ) : categories.length === 0 ? (
                <p className="text-zinc-500">Tidak ada kategori tersedia.</p>
              ) : (
                <div className="flex flex-col gap-4">
                  {categories.map((category) => (
                    <div
                      key={category.id}
                      className="flex flex-col gap-4 rounded-xl border border-zinc-200 bg-zinc-50 p-6 shadow-sm transition-all hover:shadow-md dark:border-zinc-700 dark:bg-zinc-800 sm:flex-row sm:items-center"
                    >
                      <div className="flex-1">
                        <h4 className="text-lg font-semibold text-black dark:text-white">
                          {category.nama}
                        </h4>
                        <p className="text-sm text-zinc-500 dark:text-zinc-400">
                          Harga: {formatRupiah(category.harga)}
                        </p>
                      </div>

                      <Quantity
                        quantity={cart[category.id] || 0}
                        minQuantity={category.min_quantity}
                        maxQuantity={category.max_quantity}
                        onDecrease={() =>
                          updateQuantity(category.id, (cart[category.id] || 0) - 1)
                        }
                        onIncrease={() =>
                          updateQuantity(category.id, (cart[category.id] || 0) + 1)
                        }
                        disabledDecrease={(cart[category.id] || 0) <= category.min_quantity}
                        disabledIncrease={(cart[category.id] || 0) >= category.max_quantity}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Kolom Kanan: Ringkasan & Voucher (4 Columns) - TETAP DI KANAN */}
          <div className="lg:col-span-4">
            <div className="sticky top-8 rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="text-xl font-semibold text-black dark:text-white">
                Pesanan
              </h2>

              <Total
                totalTicketPrice={totalTicketPrice}
                totalFee={totalFee}
                total={total}
                voucherDiscount={voucherDiscount}
                formatRupiah={formatRupiah}
              />

              <Voucher
                voucherCode={voucherCode}
                voucherError={voucherError}
                voucherData={voucherData}
                checkingVoucher={checkingVoucher}
                setVoucherCode={setVoucherCode}
                checkVoucher={checkVoucher}
              />

              {/* Error Message */}
              {errorMessage && (
                <div className="mt-6 rounded-lg bg-red-50 p-4 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
                  {errorMessage}
                </div>
              )}

              <SyaratDanKetentuan
                mandatoryChecked={mandatoryChecked}
                onMandatoryChange={handleMandatoryChange}
                nonMandatoryChecked={nonMandatoryChecked}
                onNonMandatoryChange={handleNonMandatoryChange}
                mandatoryError={mandatoryError}
              />

              {/* Checkout Button */}
              <button
                onClick={onSubmit}
                disabled={
                  isLoading ||
                  total === 0 ||
                  !dokuScriptLoaded ||
                  !selectedJenisQuantity ||
                  !mandatoryChecked
                }
                className="mt-6 w-full rounded-full bg-black py-4 text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
              >
                {isLoading ? "Memproses..." : "Bayar Sekarang"}
              </button>

              {!dokuScriptLoaded && (
                <p className="mt-2 text-center text-xs text-zinc-500">
                  Memuat sistem pembayaran...
                </p>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* ✅ 3. Footer DI LUAR MAIN - AKAN MUNCUL DI BAWAH */}
      <Footer />
    </div>
  );
}