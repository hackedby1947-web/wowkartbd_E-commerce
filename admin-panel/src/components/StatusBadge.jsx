export default function StatusBadge({ status }) {

  const styles = {
    pending: "border-gray-300 text-red-400",
    processing: "border-blue-300 text-blue-600 bg-blue-50",
    shipped: "border-purple-300 text-purple-600 bg-purple-50",
    delivered: "border-green-300 text-green-600 bg-green-50",
    cancelled: "border-red-300 text-red-600 bg-red-50"
  };

  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${styles[status]}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
      {status}
    </span>
  );
}