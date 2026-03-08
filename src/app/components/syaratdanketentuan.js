"use client";

import { useState } from "react";

export default function SyaratDanKetentuan({
  mandatoryChecked,
  onMandatoryChange,
  nonMandatoryChecked,
  onNonMandatoryChange,
  mandatoryError,
}) {
  return (
    <div className="flex flex-col gap-3">
      {/* Checkbox Mandatory (Wajib) */}
      <div>
        <div className="flex items-start gap-2">
          <input
            type="checkbox"
            id="mandatory-checkbox"
            checked={mandatoryChecked}
            onChange={onMandatoryChange}
            className="mt-1 h-3.5 w-3.5 rounded border-zinc-300 text-black focus:ring-black dark:border-zinc-700 dark:bg-zinc-800 dark:focus:ring-white"
          />
          <label
            htmlFor="mandatory-checkbox"
            className="flex-1 cursor-pointer text-xs text-zinc-700 dark:text-zinc-300"
          >
            Saya setuju dengan{" "}
            <a
              href="#"
              target="_blank"
              rel="noopener noreferrer"
              className="text-black underline hover:text-zinc-800 dark:text-white dark:hover:text-zinc-200"
            >
              Syarat dan Ketentuan
            </a>
          </label>
        </div>
        {mandatoryError && (
          <p className="mt-1 text-xs text-red-500">{mandatoryError}</p>
        )}
      </div>

      {/* Checkbox Non-Mandatory (Tidak Wajib) */}
      <div>
        <div className="flex items-start gap-2">
          <input
            type="checkbox"
            id="non-mandatory-checkbox"
            checked={nonMandatoryChecked}
            onChange={onNonMandatoryChange}
            className="mt-1 h-3.5 w-3.5 rounded border-zinc-300 text-black focus:ring-black dark:border-zinc-700 dark:bg-zinc-800 dark:focus:ring-white"
          />
          <label
            htmlFor="non-mandatory-checkbox"
            className="flex-1 cursor-pointer text-xs text-zinc-700 dark:text-zinc-300"
          >
            Saya setuju menerima informasi promosi dari{" "}
            <a
              href="#"
              target="_blank"
              rel="noopener noreferrer"
              className="text-black underline hover:text-zinc-800 dark:text-white dark:hover:text-zinc-200"
            >
              Website Kami
            </a>
          </label>
        </div>
      </div>
    </div>
  );
}