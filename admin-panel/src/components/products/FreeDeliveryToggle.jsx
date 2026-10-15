// Product এর Free Delivery on/off সুইচ
// free = true  → এই product এ কোনো delivery charge লাগবে না
// free = false → জেলা অনুযায়ী delivery charge লাগবে
export default function FreeDeliveryToggle({ free, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={free}
      onClick={() => onChange(!free)}
      className={`flex items-center justify-between gap-3 w-full rounded-lg border px-3 py-2 text-sm transition-colors text-left ${
        free ? "border-green-500 bg-green-50 text-green-700" : "border-gray-300 bg-white text-gray-600"
      }`}
    >
      <span className="font-semibold">{free ? "Free Delivery (কোনো চার্জ নেই)" : "Delivery Charge প্রযোজ্য"}</span>
      <span className={`relative w-10 h-5 rounded-full shrink-0 transition-colors ${free ? "bg-green-500" : "bg-gray-300"}`}>
        <span
          className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${
            free ? "left-[22px]" : "left-0.5"
          }`}
        />
      </span>
    </button>
  );
}
