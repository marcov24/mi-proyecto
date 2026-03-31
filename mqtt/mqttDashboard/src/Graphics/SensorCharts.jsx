import {
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  CartesianGrid
} from 'recharts';
import Highcharts from 'highcharts';
import HighchartsReact from 'highcharts-react-official';
import { getGasAlertColor } from '../utils/gasAlertColor';

function formatTimestamp(ts) {
  if (!ts) return '-';
  try {
    const d = new Date(ts);
    return d.toLocaleString();
  } catch {
    return ts;
  }
};

function SensorChart1({ messages }) {
  // Agrupa por sensor y formatea timestamp
  const sensors = {};
  messages.slice().reverse().forEach(msg => {
    if (!sensors[msg.sensor]) sensors[msg.sensor] = [];
    sensors[msg.sensor].push({
      timestamp: formatTimestamp(msg.timestamp),
      valor: msg.valor
    });
  });
  return (
    <div style={{ background: '#fff', borderRadius: 8, boxShadow: '0 2px 8px #0001', padding: 16 }}>
      <h3>Gráficos en tiempo real</h3>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="timestamp" />
          <YAxis />
          <Tooltip />
          <Legend />
          {Object.entries(sensors).map(([sensor, data]) => (
            <Line
              key={sensor}
              type="monotone"
              dataKey="valor"
              data={data}
              name={sensor}
              stroke={'#' + ((Math.abs(sensor.split('').reduce((a, c) => a + c.charCodeAt(0), 0)) % 0xffffff).toString(16).padStart(6, '0'))}
              dot={false}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};


const neonColors = {
  'O2': '#00d1ff',
  'CO2': '#00ff7f',
  'NO2': '#ff9f0a',
  'CO': '#ff453a',
  'default': '#888888'
};

function SensorChart2({ messages, selectedGas }) {
  // Configuración dinámica del color
  const activeColor = selectedGas ? (neonColors[selectedGas] || neonColors.default) : neonColors.default;

  // 1. Pivotar los datos: Agrupar por timestamp formateado
  // Esto crea objetos "anchos": { timestamp: "10:00:00", CO2: 400, O2: 21, ... }
  const pivotedData = [];
  const timeMap = new Map();

  // Ordenamos cronológicamente (antiguos primero) para el gráfico
  const sortedMessages = messages.slice().reverse();

  sortedMessages.forEach(msg => {
    const ts = formatTimestamp(msg.timestamp);
    if (!timeMap.has(ts)) {
      timeMap.set(ts, { timestamp: ts });
      pivotedData.push(timeMap.get(ts));
    }

    // Identificar tipo de gas del mensaje
    const topic = (msg.topic || "").toLowerCase();
    let gasType = null;
    if (topic.includes('dioxido')) gasType = 'CO2';
    else if (topic.includes('oxido_nitroso')) gasType = 'NO2';
    else if (topic.includes('oxigeno')) gasType = 'O2';
    else if (topic.includes('monoxido')) gasType = 'CO';

    if (gasType) {
      const entry = timeMap.get(ts);
      entry[gasType] = parseFloat(msg.valor);
    }
  });

  // Lista de gases a mostrar (orden fijo o dinámico)
  const allGases = ['O2', 'CO2', 'NO2', 'CO'];
  const gasesToShow = selectedGas ? [selectedGas] : allGases;

  return (
    <div style={{
      background: 'linear-gradient(145deg, #1a1a1a, #0a0a0a)',
      borderRadius: '16px',
      boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
      padding: '20px',
      border: `1px solid ${selectedGas ? activeColor : '#333'}`,
      transition: 'all 0.3s ease',
    }}>
      <h3 style={{ color: selectedGas ? activeColor : '#fff', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
        <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: selectedGas ? activeColor : '#fff', boxShadow: `0 0 10px ${selectedGas ? activeColor : '#fff'}` }}></span>
        Tendencia en Tiempo Real {selectedGas ? `(${selectedGas})` : ''}
      </h3>
      <ResponsiveContainer width="100%" height={350}>
        <AreaChart data={pivotedData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <defs>
            {/* {Object.entries(neonColors).map(([gas, color]) => (
              <linearGradient key={gas} id={`color-${gas}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={color} stopOpacity={0.3} />
                <stop offset="95%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            ))} */}
            {gasesToShow.map(gas => {
              const values = pivotedData.map(d => d[gas]).filter(v => v !== undefined);
              const alertColor = getGasAlertColor(gas, values);
              const finalColor = alertColor !== 'transparent' ? alertColor : (neonColors[gas] || neonColors.default);
              return (
                <linearGradient key={gas} id={`color-${gas}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={finalColor} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={finalColor} stopOpacity={0} />
                </linearGradient>
              )
            })}
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
          <XAxis
            dataKey="timestamp"
            stroke="#666"
            tick={{ fill: '#666', fontSize: 12 }}
            interval="preserveStartEnd"
            minTickGap={20}
          />
          <YAxis
            stroke="#666"
            tick={{ fill: '#666', fontSize: 12 }}
          />
          <Tooltip
            contentStyle={{ backgroundColor: '#000', border: '1px solid #333', borderRadius: '8px', color: '#fff' }}
            itemStyle={{ color: '#fff' }}
            labelStyle={{ color: '#888' }}
          />
          <Legend wrapperStyle={{ paddingTop: '10px' }} />

          {gasesToShow.map(gas => {
            const values = pivotedData.map(d => d[gas]).filter(v => v !== undefined);
            const alertColor = getGasAlertColor(gas, values);
            const finalColor = alertColor !== 'transparent' ? alertColor : (neonColors[gas] || neonColors.default);
            return (
              <Area
                key={gas}
                type="monotone"
                dataKey={gas} // Usamos la key pivotada (CO2, O2, etc.)
                name={gas}
                stroke={finalColor}
                strokeWidth={selectedGas ? 3 : 2}
                fill={`url(#color-${gas})`}
                connectNulls={true} // Importante para unir puntos si hay huecos
                fillOpacity={selectedGas ? 1 : 0.1}
                activeDot={{ r: 6, strokeWidth: 0 }}
              />
            )
          })}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

function SensorHighChart({ messages }) {
  const data = messages.map(msg => [new Date(msg.timestamp).getTime(), msg.valor]);
  const options = {
    title: {
      text: 'Valores de sensores',
    },
    xAxis: {
      type: 'datetime',
    },
    series: [{
      name: 'Sensor',
      data,
      type: 'line'
    }]
  };
  return (
    <div>
      <h3>Gráfico Highcharts</h3>
      <HighchartsReact highcharts={Highcharts} options={options} />
    </div>
  );
};

export { SensorChart1, SensorChart2, SensorHighChart };