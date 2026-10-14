// src/hooks/useLiveVisitors.js
import { useEffect, useState } from 'react';
import socket from '../socket/socket.js';

export default function useLiveVisitors() {
  const [liveCount, setLiveCount]   = useState(0);
  const [pageBreakdown, setPageBreakdown] = useState({});
  const [dbLive, setDbLive]         = useState(0);
  const [stats, setStats]           = useState(null);
  const [loading, setLoading]       = useState(true);

  useEffect(() => {
    // Socket connect + admin room join
    socket.connect();
    socket.emit('admin_join');

    // Live visitor details (WebSocket)
    socket.on('visitor_details', (data) => {
      setLiveCount(data.live);
      setDbLive(data.dbLive || 0);
      setPageBreakdown(data.pages || {});
      setLoading(false);
    });

    // DB থেকে stats (REST)
    const fetchStats = () => {
      fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/visitors/stats`)
        .then(r => r.json())
        .then(d => {
          if (d.success) setStats(d.stats);
        })
        .catch(console.error);
    };

    fetchStats();
    // প্রতি ৫ মিনিটে stats refresh
    const interval = setInterval(fetchStats, 5 * 60 * 1000);

    return () => {
      socket.off('visitor_details');
      socket.disconnect();
      clearInterval(interval);
    };
  }, []);

  return { liveCount, dbLive, pageBreakdown, stats, loading };
}