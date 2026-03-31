import React, { useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine } from 'recharts';

function formatTimestamp(ts) {
  if (!ts) return '-';
  try {
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  } catch {
    return ts;
  }
};

const getGasConfig = (topic = "") => {
  const t = topic.toLowerCase();
  if (t.includes('oxigeno')) return { label: 'O2', unit: '%VOL', color: '#00D1FF' }; // Cyan
  if (t.includes('dioxido')) return { label: 'CO2', unit: '%VOL', color: '#55BF3B' }; // Green
  if (t.includes('oxido_nitroso')) return { label: 'NO2', unit: 'PPM', color: '#FF9F0A' }; // Orange
  if (t.includes('monoxido')) return { label: 'CO', unit: 'PPM', color: '#FF453A' }; // Red
  return { label: 'Unknown', unit: '', color: '#888' };
};

const getWapsiId = (topic = "") => {
  const parts = topic.split('/');
  if (parts.length >= 4) {
    return `${parts[2]} / ${parts[3]}`.toUpperCase();
  }
  return "MONITOR DE GASES";
};

// --- Sub-components ---

const StatusCard = ({ label, value, unit, color }) => {
  return (
    <div style={{
      background: 'rgba(20, 20, 20, 0.6)',
      backdropFilter: 'blur(10px)',
      border: `1px solid ${color}40`,
      borderRadius: '16px',
      padding: '24px',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      boxShadow: `0 8px 32px 0 rgba(0, 0, 0, 0.3)`,
      position: 'relative',
      overflow: 'hidden',
      transition: 'transform 0.2s',
      cursor: 'default'
    }}>
      <div style={{
        position: 'absolute',
        top: 0, right: 0,
        width: '80px', height: '80px',
        background: `radial-gradient(circle at top right, ${color}20, transparent 70%)`
      }} />

      <div style={{ color: '#888', fontSize: '14px', fontWeight: '600', letterSpacing: '1px', marginBottom: '8px' }}>
        {label}
      </div>

      <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px' }}>
        <span style={{ color: '#fff', fontSize: '48px', fontWeight: 'bold', textShadow: `0 0 20px ${color}40` }}>
          {value}
        </span>
        <span style={{ color: color, fontSize: '14px', fontWeight: 'bold' }}>{unit}</span>
      </div>

      <div style={{ height: '4px', width: '100%', background: '#333', marginTop: '20px', borderRadius: '2px', overflow: 'hidden' }}>
        <div style={{ height: '100%', width: '60%', background: color, boxShadow: `0 0 10px ${color}` }} />
      </div>
    </div>
  );
};

const LiveChart = ({ data }) => {
  return (
    <div style={{
      background: 'rgba(20, 20, 20, 0.6)',
      backdropFilter: 'blur(10px)',
      border: '1px solid #333',
      borderRadius: '16px',
      padding: '20px',
      boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.3)',
      marginTop: '24px'
    }}>
      <h3 style={{ color: '#fff', margin: '0 0 20px 0', fontSize: '16px', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span style={{ width: '8px', height: '8px', background: '#00ff7f', borderRadius: '50%', boxShadow: '0 0 8px #00ff7f' }}></span>
        Tendencia en Tiempo Real
      </h3>
      <div style={{ height: '350px', width: '100%' }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="colorVal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#00ff7f" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#00ff7f" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
            <XAxis
              dataKey="timestamp"
              stroke="#666"
              tick={{ fill: '#666', fontSize: 12 }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke="#666"
              tick={{ fill: '#666', fontSize: 12 }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              contentStyle={{ backgroundColor: '#000', border: '1px solid #333', borderRadius: '8px', color: '#fff' }}
              itemStyle={{ color: '#00ff7f' }}
            />
            <Area
              type="monotone"
              dataKey="valor"
              stroke="#00ff7f"
              strokeWidth={3}
              fillOpacity={1}
              fill="url(#colorVal)"
              animationDuration={500}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

const ModernTable = ({ messages }) => {
  return (
    <div style={{
      background: 'rgba(20, 20, 20, 0.6)',
      backdropFilter: 'blur(10px)',
      border: '1px solid #333',
      borderRadius: '16px',
      padding: '24px',
      marginTop: '24px',
      overflowX: 'auto'
    }}>
      <h3 style={{ color: '#fff', margin: '0 0 20px 0', fontSize: '16px', fontWeight: '500' }}>
        Registro de Datos
      </h3>
      <table style={{ width: '100%', borderCollapse: 'collapse', color: '#ccc' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid #333', textAlign: 'left' }}>
            <th style={{ padding: '12px', color: '#666', fontSize: '12px', textTransform: 'uppercase' }}>Hora</th>
            <th style={{ padding: '12px', color: '#666', fontSize: '12px', textTransform: 'uppercase' }}>Sensor / Tópico</th>
            <th style={{ padding: '12px', color: '#666', fontSize: '12px', textTransform: 'uppercase' }}>Valor</th>
            <th style={{ padding: '12px', color: '#666', fontSize: '12px', textTransform: 'uppercase' }}>Estado</th>
          </tr>
        </thead>
        <tbody>
          {messages.slice(0, 10).map((msg, i) => {
            const { label, unit, color } = getGasConfig(msg.topic);
            return (
              <tr key={i} style={{ borderBottom: '1px solid #222' }}>
                <td style={{ padding: '16px 12px', fontFamily: 'monospace' }}>{formatTimestamp(msg.timestamp)}</td>
                <td style={{ padding: '16px 12px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ color: color, fontWeight: 'bold' }}>{label}</span>
                    <span style={{ fontSize: '10px', color: '#555' }}>{msg.topic}</span>
                  </div>
                </td>
                <td style={{ padding: '16px 12px', fontSize: '16px', fontWeight: '500', color: '#fff' }}>
                  {msg.valor} <small style={{ color: '#666', fontSize: '12px' }}>{unit}</small>
                </td>
                <td style={{ padding: '16px 12px' }}>
                  <div style={{
                    display: 'inline-flex', alignItems: 'center', gap: '6px',
                    padding: '4px 8px', borderRadius: '4px', background: `${color}20`, color: color, fontSize: '12px'
                  }}>
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: color }}></span>
                    Active
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default function Dashboard({ sensors, messages }) {
  // 1. Process data for the status cards (latest unique value per sensor)
  const latestStatus = useMemo(() => {
    const status = {};
    messages.forEach(msg => {
      const { label, unit, color } = getGasConfig(msg.topic);
      // Only keep latest based on timestamp if needed, but array is usually appended? 
      // Assuming top is newest or need to search. 
      // If messages is historical log, let's just reverse iterate or use object map
      if (!status[label]) {
        status[label] = { ...msg, unit, color, label };
      }
    });
    // Ensure we have entry even if no msg? No, just show what we have.
    return status;
  }, [messages]);

  // 2. Process data for Chart (Just formatting)
  const chartData = useMemo(() => {
    return messages.map(m => ({
      timestamp: formatTimestamp(m.timestamp),
      valor: parseFloat(m.valor) || 0,
      sensor: m.sensor
    })).slice(-50); // Show last 50 points
  }, [messages]);

  // Extract Title from latest message
  const title = messages.length > 0 ? getWapsiId(messages[0].topic) : "DASHBOARD";

  return (
    <div style={{
      minHeight: '100vh',
      background: '#050505',
      padding: '40px',
      fontFamily: "'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    }}>

      {/* Header */}
      <div style={{ marginBottom: '40px', borderBottom: '1px solid #222', paddingBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ color: '#fff', margin: 0, fontSize: '24px', fontWeight: '300', letterSpacing: '2px' }}>
            {title.split('/')[0]} <span style={{ color: '#444' }}>/</span> <span style={{ fontWeight: '600', color: '#00ff7f' }}>{title.split('/')[1] || ''}</span>
          </h1>
          <div style={{ color: '#666', fontSize: '12px', marginTop: '8px' }}>SYSTEM MONITORING • LIVE</div>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <div style={{ background: '#111', color: '#666', padding: '8px 16px', borderRadius: '8px', fontSize: '12px' }}>
            {new Date().toLocaleDateString()}
          </div>
        </div>
      </div>

      {/* Status Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        gap: '24px'
      }}>
        {/* We want fixed order? Or dynamic? Dynamic for now */}
        {Object.values(latestStatus).map((s, i) => (
          <StatusCard
            key={i}
            label={s.label}
            value={s.valor}
            unit={s.unit}
            color={s.color}
          />
        ))}
        {Object.keys(latestStatus).length === 0 && (
          <div style={{ color: '#666' }}>Esperando datos de sensores...</div>
        )}
      </div>

      {/* Main Chart */}
      <LiveChart data={chartData} />

      {/* Data Table */}
      <ModernTable messages={messages} />

    </div>
  );
}
