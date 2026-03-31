import React from 'react';
import { AreaChart, Area, ResponsiveContainer, YAxis, XAxis, CartesianGrid, Tooltip } from 'recharts';
import { getGasConfig, getWapsiId, neonColors, formatTimestamp } from '../utils/dashboardHelpers';
import { getGasAlertColor } from '../utils/gasAlertColor';

// Componente de Gráfico Detallado (Ahora Flexible y Separado)
const DetailedSensorChart = ({ data, color, gasLabel }) => {
    const alertColorSeries = getGasAlertColor(gasLabel, data.map(d => d.value));
    const finalChartColor = alertColorSeries !== 'transparent' ? alertColorSeries : color;

    return (
        <div style={{
            flex: 1,
            height: '85%', // Reducir altura (antes ocupaba 100% por stretch)
            minHeight: '100px',
            background: 'linear-gradient(145deg, #1a1a1a, #0a0a0a)',
            borderRadius: '20px',
            border: `1px solid ${alertColorSeries !== 'transparent' ? alertColorSeries : '#333'}`,
            padding: '5px 10px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            margin: '0 0 0 20px', // Margen solo a la izquierda para separar del status
            alignSelf: 'center'   // Centrar verticalmente
        }}>
            <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
                    <defs>
                        <linearGradient id={`gradient-detail-${gasLabel}`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={finalChartColor} stopOpacity={0.4} />
                            <stop offset="95%" stopColor={finalChartColor} stopOpacity={0} />
                        </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                    <XAxis dataKey="timestamp" hide />
                    <YAxis stroke="#666" tick={{ fill: '#666', fontSize: 10 }} />
                    <Tooltip
                        contentStyle={{ backgroundColor: '#000', border: '1px solid #333', borderRadius: '8px', color: '#fff' }}
                        itemStyle={{ color: '#fff' }}
                    />
                    <Area
                        type="monotone"
                        dataKey="value"
                        stroke={finalChartColor}
                        strokeWidth={2}
                        fill={`url(#gradient-detail-${gasLabel})`}
                        isAnimationActive={false}
                    />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
};

export default function SensorCards({ messages, selectedGas, onSelect }) {
    const displayOrder = ['CO', 'NO2', 'CO2', 'O2'];

    const groupedSensors = messages.reduce((acc, msg) => {
        const wapsiId = getWapsiId(msg.topic);
        if (!acc[wapsiId]) acc[wapsiId] = {};
        const { label } = getGasConfig(msg.topic);
        acc[wapsiId][label] = msg;
        return acc;
    }, {});

    const wapsiKeys = Object.keys(groupedSensors);
    if (wapsiKeys.length === 0) return (
        <div style={{
            color: '#fff', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', fontStyle: 'italic'
        }}>
            Esperando datos de sensores...
        </div>
    );

    const currentWapsiId = wapsiKeys[0];
    const currentLatestValues = groupedSensors[currentWapsiId];

    return (
        <div style={{
            height: '100%',
            display: 'flex',
            flexDirection: 'column'
        }}>
            {/* Header / Info Dispositivo */}
            <div style={{ textAlign: 'center', marginBottom: '15px', flexShrink: 0 }}>
                <div style={{ backgroundColor: '#00ff7f', color: '#000', display: 'inline-block', padding: '2px 15px', borderRadius: '20px', fontWeight: 'bold', fontSize: '0.8rem' }}>
                    MONITORIZANDO
                </div>
                <h2 style={{ color: 'white', margin: '5px 0 0 0', textTransform: 'uppercase', fontSize: '1.5rem' }}>{currentWapsiId}</h2>
            </div>

            {/* GRID DE ESTADO */}
            <div style={{
                flex: 1,
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gridTemplateRows: '1fr 1fr',
                gap: '15px',
                width: '100%',
                minHeight: '0'
            }}>
                {displayOrder.map((gasLabel) => {
                    const currentMsg = currentLatestValues[gasLabel];
                    if (!currentMsg) {
                        return (
                            <div key={gasLabel} style={{
                                background: '#111', borderRadius: '16px', border: '1px dashed #333',
                                display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#444'
                            }}>
                                <span>Esperando sensor {gasLabel}...</span>
                            </div>
                        );
                    }

                    const { unit } = getGasConfig(currentMsg.topic);
                    const valorNum = parseFloat(currentMsg.valor) || 0;
                    const entero = Math.floor(valorNum);
                    const decimales = (valorNum % 1).toFixed(2).split('.')[1];

                    const alertBg = getGasAlertColor(gasLabel, [valorNum]);
                    const colorBase = neonColors[gasLabel] || neonColors.default;
                    const isSelected = selectedGas === gasLabel;

                    const backgroundColor = alertBg !== 'transparent' 
                        ? alertBg 
                        : (isSelected ? `${colorBase}11` : '#0f0f0f');

                    const targetTopic = currentMsg.topic;
                    const historyData = messages
                        .filter(m => m.topic === targetTopic)
                        .slice(0, 50)
                        .reverse()
                        .map(m => ({
                            timestamp: formatTimestamp(m.timestamp),
                            value: parseFloat(m.valor)
                        }));

                    return (
                        <div
                            key={gasLabel}
                            onClick={() => onSelect(gasLabel)}
                            style={{
                                display: 'flex',
                                gap: '15px', // Separación entre la caja de valor y la gráfica
                                cursor: 'pointer',
                                height: '100%',
                                // alignItems: 'center', // REMOVIDO para que la gráfica (derecha) se estire (stretch por defecto)
                            }}
                        >
                            {/* Panel Izquierdo: Valor y Etiqueta (Caja Separada) */}
                            <div style={{
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'center',
                                alignItems: 'center', // Centrar contenido horizontalmente
                                background: backgroundColor,
                                border: alertBg !== 'transparent' ? `2px solid ${alertBg}` : (isSelected ? `2px solid ${colorBase}` : `1px solid #333`),
                                borderRadius: '20px',
                                padding: '20px',
                                width: '250px',
                                height: '250px',
                                flex: '0 0 auto',
                                transition: 'all 0.3s',
                                boxShadow: isSelected ? `0 0 15px ${colorBase}33` : 'none',
                                alignSelf: 'center',
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                                    <span style={{
                                        width: '12px', height: '12px', borderRadius: '50%',
                                        background: colorBase, boxShadow: `0 0 8px ${colorBase}`
                                    }}></span>
                                    <span style={{ color: '#888', fontWeight: 'bold', fontSize: '1.8rem' }}>{gasLabel}</span>
                                </div>

                                <div style={{ display: 'flex', alignItems: 'baseline' }}>
                                    <span style={{ fontSize: '5rem', fontWeight: 'bold', color: '#fff', lineHeight: 1 }}>
                                        {entero}
                                    </span>
                                    <span style={{ fontSize: '2.5rem', color: '#888', marginLeft: '4px' }}>
                                        .{decimales}
                                    </span>
                                </div>
                                <span style={{ fontSize: '1.5rem', color: '#666', marginTop: '5px' }}>
                                    {unit}
                                </span>
                            </div>

                            {/* Panel Derecho: Gráfico (Componente Separado) */}
                            {/* DetailedSensorChart ya tiene sus propios estilos de contenedor ahora */}
                            <DetailedSensorChart
                                data={historyData}
                                color={colorBase}
                                gasLabel={gasLabel}
                            />
                        </div>
                    );
                })}
            </div>
        </div>
    );
};
