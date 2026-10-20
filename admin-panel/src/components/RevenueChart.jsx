import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const tk = (n) => `৳${Number(n || 0).toLocaleString('en-IN')}`;

// 📈 আসল data (backend থেকে) — data না দিলে খালি দেখায়
const RevenueChart = ({ data = [] }) => {
  const empty = !data.some((d) => d.revenue > 0 || d.orders > 0);

  return (
    <div className="w-full h-80 relative">
      {empty && (
        <div className="absolute inset-0 flex items-center justify-center text-sm font-semibold text-slate-400 z-10">
          এই সময়ে এখনো কোনো delivered order নেই
        </div>
      )}
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <defs>
            {/* Gradient Effect for Premium Look */}
            <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
              <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
            </linearGradient>
            <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.25}/>
              <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
            </linearGradient>
          </defs>

          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />

          <XAxis
            dataKey="name"
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 600 }}
            dy={10}
          />

          <YAxis
            axisLine={false}
            tickLine={false}
            width={56}
            tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : v)}
            tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 600 }}
          />

          <Tooltip
            formatter={(value, name) => [name === 'orders' ? `${value}টা` : tk(value), { revenue: 'আয়', profit: 'লাভ', orders: 'Order' }[name] || name]}
            contentStyle={{
              borderRadius: '12px',
              border: 'none',
              boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
              padding: '10px'
            }}
            cursor={{ stroke: '#6366f1', strokeWidth: 2 }}
          />

          <Area
            type="monotone"
            dataKey="revenue"
            stroke="#6366f1"
            strokeWidth={4}
            fillOpacity={1}
            fill="url(#colorRevenue)"
            animationDuration={1200}
          />
          <Area
            type="monotone"
            dataKey="profit"
            stroke="#10b981"
            strokeWidth={2.5}
            fillOpacity={1}
            fill="url(#colorProfit)"
            animationDuration={1200}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export default RevenueChart;
