import React from 'react';
import { SensorChart1, SensorChart2, SensorHighChart } from '../Graphics/SensorCharts';

function formatTimestamp(ts) {
  if (!ts) return '-';
  try {
    const d = new Date(ts);
    return d.toLocaleString();
  } catch {
    return ts;
  }
};

// function SensorCards({ sensors }) {
//   return (
//     <div style={{ display: 'flex', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
//       {Object.values(sensors).map(sensor => (
//         <div key={sensor.sensor} style={{ background: '#fff', padding: 16, borderRadius: 8, minWidth: 180, boxShadow: '0 2px 8px #0001' }}>
//           <div><b>Sensor:</b> {sensor.sensor}</div>
//           <div><b>Valor:</b> {sensor.valor}</div>
//           <div><b>Marca de Tiempo:</b> <small>{formatTimestamp(sensor.timestamp)}</small></div>
//         </div>
//       ))}
//     </div>
//   );
// };

// Configuración de visualización según el tipo de gas detectado en el tópico
const getGasConfig = (topic = "") => {
  const t = topic.toLowerCase();
  if (t.includes('oxigeno')) return { label: 'O2', unit: '%VOL' };
  if (t.includes('dioxido')) return { label: 'CO2', unit: '%VOL' };
  if (t.includes('oxido_nitroso')) return { label: 'NO2', unit: 'PPM' };
  if (t.includes('monoxido')) return { label: 'CO', unit: 'PPM' };
  return { label: '?', unit: '' };
};

// Extrae el ID del sensor del tópico (ej: tentadora/wapsi_666)
const getWapsiId = (topic = "") => {
  const parts = topic.split('/');
  // Basado en tu estructura: julcani/ventilacion/[UBICACION]/[ID_WAPSI]/...
  if (parts.length >= 4) {
    return `${parts[2]}/${parts[3]}`;
  }
  return "Desconocido";
};

function SensorCards({ messages }) {
  // 1. Agrupar los mensajes por el ID del sensor (Wapsi)
  const groupedSensors = messages.reduce((acc, msg) => {
    const wapsiId = getWapsiId(msg.topic);
    if (!acc[wapsiId]) acc[wapsiId] = {};

    // Guardamos solo el último valor recibido para cada tipo de gas dentro de ese Wapsi
    const { label } = getGasConfig(msg.topic);
    acc[wapsiId][label] = msg;
    return acc;
  }, {});

  // 2. Seleccionamos el primer sensor encontrado para mostrar (para no mezclar)
  // O podrías pasar un "selectedWapsi" como prop.
  const wapsiKeys = Object.keys(groupedSensors);
  if (wapsiKeys.length === 0) return <div style={{ color: '#fff' }}>No hay datos...</div>;

  const currentWapsiId = wapsiKeys[0]; // Tomamos el primero disponible
  const currentData = groupedSensors[currentWapsiId];

  // Orden específico para que coincida con la Imagen 1
  const displayOrder = ['CO', 'NO2', 'CO2', 'O2'];

  return (
    <div style={{ minHeight: '50vh', padding: '20px' }}>
      {/* Título dinámico basado en el sensor actual */}
      <div style={{ textAlign: 'center', marginBottom: '30px' }}>
        <div style={{ backgroundColor: '#00ff7f', color: '#000', display: 'inline-block', padding: '2px 15px', borderRadius: '20px', fontWeight: 'bold', fontSize: '0.8rem' }}>
          JULCANI
        </div>
        <h2 style={{ margin: '10px 0 5px 0', textTransform: 'uppercase' }}>{currentWapsiId}</h2>
        {/* <div style={{ color: '#666', fontSize: '0.9rem' }}>Dashboard de Ventilación</div> */}
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(2, 200px)',
        gridTemplateRows: 'repeat(2, 200px)',
        // gap: '30px', 
        justifyContent: 'center',
        alignContent: 'center'
      }}>
        {displayOrder.map((gasLabel) => {
          const data = currentData[gasLabel];
          if (!data) return null; // Si falta un gas, no mostramos el cuadro

          const { unit } = getGasConfig(data.topic);
          const valorNum = parseFloat(data.valor) || 0;
          const entero = Math.floor(valorNum);
          const decimales = (valorNum % 1).toFixed(2).split('.')[1];

          return (
            <div key={gasLabel} style={{
              background: 'linear-gradient(145deg, #151515, #050505)',
              width: '240px',
              height: '240px',
              borderRadius: '50px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              border: '1px solid #222',
              position: 'relative'
            }}>
              <div style={{ color: '#fff', fontSize: '1.4rem', fontWeight: 'bold' }}>{gasLabel}</div>

              <div style={{ color: '#00ff7f', fontSize: '5.5rem', fontWeight: 'bold', lineHeight: '1' }}>
                {entero}
              </div>

              <div style={{ color: '#00ff7f', fontSize: '1.2rem', fontWeight: '600' }}>
                .{decimales} <span style={{ color: '#555', fontSize: '0.8rem' }}>{unit}</span>
              </div>

              {/* Efecto neón inferior */}
              <div style={{
                position: 'absolute',
                bottom: '20px',
                width: '60%',
                height: '4px',
                background: '#00ff7f',
                borderRadius: '10px',
                boxShadow: '0 0 15px #00ff7f'
              }} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MessageTable({ messages }) {
  return (
    <div style={{ background: '#fff', borderRadius: 8, boxShadow: '0 2px 8px #0001', marginBottom: 24, overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ background: '#f0f0f0' }}>
            <th style={{ padding: 8 }}>Tópico</th>
            <th style={{ padding: 8 }}>Marca de Tiempo</th>
            <th style={{ padding: 8 }}>Sensor</th>
            <th style={{ padding: 8 }}>Valor</th>
          </tr>
        </thead>
        <tbody>
          {messages.map((msg, i) => (
            <tr key={i}>
              <td style={{ padding: 8 }}>{msg.topic || '-'}</td>
              <td style={{ padding: 8 }}>{formatTimestamp(msg.timestamp)}</td>
              <td style={{ padding: 8 }}>{msg.sensor}</td>
              <td style={{ padding: 8 }}>{msg.valor}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default function Dashboard({ sensors, messages }) {
  return (
    <div>
      <SensorCards messages={messages} />
      {/* <SensorChart1 messages={messages.slice(0, 50)} /> */}
      <SensorChart2 messages={messages.slice(0, 50)} />
      {/* <SensorHighChart messages={messages.slice(0, 50)} /> */}
      <MessageTable messages={messages} />
    </div>
  );
};
