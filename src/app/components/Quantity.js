"use client";

export default function Quantity({
  quantity,
  minQuantity,
  maxQuantity,
  onDecrease,
  onIncrease,
  disabledDecrease,
  disabledIncrease,
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1 dark:border-zinc-700 dark:bg-zinc-800">
      <button
        onClick={onDecrease}
        disabled={disabledDecrease}
        className="text-zinc-500 hover:text-black dark:text-zinc-400 dark:hover:text-white disabled:opacity-30"
      >
        -
      </button>
      <span className="w-8 text-center text-sm font-medium text-black dark:text-white">
        {quantity}
      </span>
      <button
        onClick={onIncrease}
        disabled={disabledIncrease}
        className="text-zinc-500 hover:text-black dark:text-zinc-400 dark:hover:text-white disabled:opacity-30"
      >
        +
      </button>
    </div>
  );
}