const StatCard = ({ title, value, change, isPositive }) => (
  <div className="bg-white p-6 rounded-xl border flex-1">
    <div className="flex justify-between items-start mb-4">
      <p className="text-sm font-medium text-gray-500 uppercase">{title}</p>
      <button className="text-gray-400">...</button>
    </div>
    <h3 className="text-2xl font-bold mb-2">{value}</h3>
    <p className={`text-sm ${isPositive ? 'text-green-500' : 'text-red-500'}`}>
      {isPositive ? '↑' : '↓'} {change} <span className="text-gray-400 ml-1">Last 7 days</span>
    </p>
  </div>
);

export default StatCard;