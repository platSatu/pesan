"use client";

export default function Total({
  totalTicketPrice,
  totalFee,
  total,
  voucherDiscount,
  formatRupiah,
}) {
  return (
    <div className="mt-6 space-y-4 border-t border-zinc-200 pt-6 dark:border-zinc-800">
      <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
        <span>Total Harga Tiket</span>
        <span>{formatRupiah(totalTicketPrice)}</span>
      </div>
      <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
        <span>Fee Payment Gateway</span>
        <span>{formatRupiah(totalFee)}</span>
      </div>
      {voucherDiscount > 0 && (
        <div className="flex justify-between text-green-600 dark:text-green-400">
          <span>Diskon Voucher</span>
          <span>-{formatRupiah(voucherDiscount)}</span>
        </div>
      )}
      <div className="flex justify-between text-xl font-bold text-black dark:text-white">
        <span>Total</span>
        <span>{formatRupiah(total)}</span>
      </div>
    </div>
  );
}