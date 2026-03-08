"use client";

export default function Voucher({
  voucherCode,
  voucherError,
  voucherData,
  checkingVoucher,
  setVoucherCode,
  checkVoucher,
}) {
  return (
    <div className="mt-6 mb-3">
      <label className="mb-2 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
        Kode Voucher (Opsional)
      </label>
      <div className="flex gap-2">
        <input
          type="text"
          placeholder="Masukkan kode voucher"
          value={voucherCode}
          onChange={(e) => setVoucherCode(e.target.value)}
          className="flex-1 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-black focus:border-black focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
        />
        <button
          onClick={checkVoucher}
          disabled={checkingVoucher || !voucherCode.trim()}
          className="rounded-lg bg-zinc-200 px-4 py-2 text-sm font-medium text-black transition-colors hover:bg-zinc-300 disabled:opacity-50 dark:bg-zinc-800 dark:text-white dark:hover:bg-zinc-700"
        >
          {checkingVoucher ? "Cek..." : "Cek"}
        </button>
      </div>
      {voucherError && (
        <p className="mt-2 text-sm text-red-500">{voucherError}</p>
      )}
      {voucherData && (
        <p className="mt-2 text-sm text-green-600 dark:text-green-400">
          Voucher valid! Diskon diterapkan.
        </p>
      )}
    </div>
  );
}