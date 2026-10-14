import useLiveVisitors from '../hooks/useLiveVisitors.js';

export default function LiveVisitor() {
  const { liveCount, pageBreakdown, stats, loading } = useLiveVisitors();

  // Loading State
  if (loading) {
    return (
      <div style={{ padding: '20px', textAlign: 'center', color: '#6b7280' }}>
        <div className="spinner" style={{ marginBottom: '10px' }}>⏳</div>
        <p>লোড হচ্ছে, দয়া করে অপেক্ষা করুন...</p>
      </div>
    );
  }

  return (
    <div style={{ 
      display: 'flex', 
      flexDirection: 'column', 
      gap: '24px', 
      padding: '20px',
      fontFamily: "'Segoe UI', Roboto, sans-serif",
      backgroundColor: '#f9fafb',
      borderRadius: '12px'
    }}>
      
      {/* Header Section with Live Pulse */}
      <div style={{
        background: '#fff',
        padding: '24px',
        borderRadius: '16px',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderLeft: '6px solid #22c55e'
      }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.5rem', color: '#1f2937' }}>রিয়েল-টাইম ট্রাফিক</h2>
          <p style={{ margin: '4px 0 0', color: '#6b7280', fontSize: '14px' }}>বর্তমানে আপনার সাইটে কতজন আছেন</p>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', justifyContent: 'flex-end' }}>
            <span style={{
              width: 12, height: 12, borderRadius: '50%',
              background: '#22c55e', display: 'inline-block',
              boxShadow: '0 0 0 rgba(34, 197, 94, 0.4)',
              animation: 'pulse 2s infinite'
            }} />
            <span style={{ fontSize: '32px', fontWeight: '800', color: '#111827' }}>{liveCount}</span>
          </div>
          <span style={{ fontSize: '14px', color: '#22c55e', fontWeight: '600' }}>Active Now</span>
        </div>
      </div>

      {/* Stats Overview Grid */}
      {stats && (
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', 
          gap: '16px' 
        }}>
          <StatBox label="আজকে" value={stats.today} color="#3b82f6" icon="📅" />
          <StatBox label="এই সপ্তাহে" value={stats.week} color="#8b5cf6" icon="📊" />
          <StatBox label="এই মাসে" value={stats.month} color="#f59e0b" icon="📈" />
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
        
        {/* Page breakdown Table */}
        {Object.keys(pageBreakdown).length > 0 && (
          <div style={{ 
            background: '#fff', 
            padding: '20px', 
            borderRadius: '16px',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' 
          }}>
            <h3 style={{ marginTop: 0, fontSize: '18px', borderBottom: '1px solid #f3f4f6', paddingBottom: '12px' }}>
              📍 জনপ্রিয় পেজসমূহ
            </h3>
            <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ color: '#6b7280', fontSize: '13px' }}>
                    <th style={{ textAlign: 'left', padding: '12px 8px' }}>ইউআরএল</th>
                    <th style={{ textAlign: 'right', padding: '12px 8px' }}>ভিজিটর</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(pageBreakdown)
                    .sort((a, b) => b[1] - a[1])
                    .map(([page, count], index) => (
                      <tr key={page} style={{ borderBottom: '1px solid #f9fafb' }}>
                        <td style={{ padding: '10px 8px', fontSize: '14px', color: '#374151' }}>
                          <span style={{ color: '#9ca3af', marginRight: '8px' }}>{index + 1}.</span>
                          {page === '/' ? 'Home Page' : page}
                        </td>
                        <td style={{ padding: '10px 8px', textAlign: 'right' }}>
                          <span style={{ 
                            background: '#eff6ff', 
                            color: '#1d4ed8', 
                            padding: '4px 10px', 
                            borderRadius: '12px', 
                            fontSize: '13px', 
                            fontWeight: 'bold' 
                          }}>{count}</span>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Device breakdown */}
        {stats?.deviceBreakdown?.length > 0 && (
          <div style={{ 
            background: '#fff', 
            padding: '20px', 
            borderRadius: '16px',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' 
          }}>
            <h3 style={{ marginTop: 0, fontSize: '18px', borderBottom: '1px solid #f3f4f6', paddingBottom: '12px' }}>
              📱 ডিভাইস অ্যানালিটিক্স
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '16px' }}>
              {stats.deviceBreakdown.map(d => (
                <div key={d._id} style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '12px',
                  background: '#f8fafc',
                  borderRadius: '12px',
                  transition: 'transform 0.2s'
                }}>
                  <div style={{ 
                    fontSize: '24px', 
                    background: '#fff', 
                    width: '45px', 
                    height: '45px', 
                    display: 'flex', 
                    justifyContent: 'center', 
                    alignItems: 'center',
                    borderRadius: '10px',
                    marginRight: '12px',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
                  }}>
                    {d._id === 'mobile' ? '📱' : d._id === 'tablet' ? '📟' : '💻'}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '12px', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{d._id}</div>
                    <div style={{ fontWeight: 'bold', fontSize: '18px', color: '#1f2937' }}>{d.count}</div>
                  </div>
                  <div style={{ fontSize: '12px', color: '#9ca3af' }}>ব্যবহারকারী</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes pulse {
          0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(34, 197, 94, 0.7); }
          70% { transform: scale(1); box-shadow: 0 0 0 10px rgba(34, 197, 94, 0); }
          100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(34, 197, 94, 0); }
        }
      `}</style>
    </div>
  );
}

function StatBox({ label, value, color, icon }) {
  return (
    <div style={{ 
      background: '#fff', 
      padding: '20px', 
      textAlign: 'center', 
      borderRadius: '16px',
      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
      borderBottom: `4px solid ${color}`
    }}>
      <div style={{ fontSize: '24px', marginBottom: '8px' }}>{icon}</div>
      <div style={{ fontSize: '28px', fontWeight: '800', color: '#111827' }}>{value}</div>
      <div style={{ fontSize: '14px', color: '#6b7280', marginTop: '4px', fontWeight: '500' }}>{label}</div>
    </div>
  );
}