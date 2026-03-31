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

function SensorChart2({ messages }) {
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
        <AreaChart>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="timestamp" />
          <YAxis />
          <Tooltip />
          <Legend />
          {Object.entries(sensors).map(([sensor, data]) => (
            <Area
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