import React, { useState, useMemo } from 'react';
import { neonColors, getGasConfig, getWapsiId } from '../utils/dashboardHelpers';
import { SensorChart2 } from '../Graphics/SensorCharts';
import SensorCards from './SensorCards';
import MessageTable from './MessageTable';
import Sidebar from './Sidebar';
import DateRangeControl from './DateRangeControl';
import MQTTConnection from './MQTTConnection';
import TopicSubscription from './TopicSubscription';

const FilterSection = ({ uniqueWapsis, gasFilters, selectedWapsi, selectedGas, toggleWapsi, toggleGas, children }) => {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '20px', background: '#111', padding: '15px', borderRadius: '12px', border: '1px solid #222', marginBottom: '20px' }}>

      {/* Grupo Izquierdo: Dispositivos y Sensores */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px', alignItems: 'flex-start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span style={{ color: '#aaa', fontSize: '0.8rem', fontWeight: 'bold' }}>DISPOSITIVOS</span>
          <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
            {uniqueWapsis.length === 0 && <span style={{ color: '#444', fontStyle: 'italic', fontSize: '0.8rem' }}>Esperando datos...</span>}
            {uniqueWapsis.map(wapsi => {
              const isActive = selectedWapsi === wapsi;
              const color = '#00ff7f';
              return (
                <button
                  key={wapsi}
                  onClick={() => toggleWapsi(wapsi)}
                  style={{
                    background: isActive ? `${color}22` : '#000',
                    color: isActive ? color : '#666',
                    border: isActive ? `1px solid ${color}` : '1px solid #333',
                    padding: '4px 12px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '0.8rem',
                    fontWeight: isActive ? 'bold' : 'normal',
                    transition: 'all 0.2s',
                    minWidth: '60px'
                  }}
                >
                  {wapsi}
                </button>
              )
            })}
          </div>
        </div>

        <div style={{ width: '1px', background: '#333', alignSelf: 'stretch', minHeight: '40px' }}></div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span style={{ color: '#aaa', fontSize: '0.8rem', fontWeight: 'bold' }}>SENSORES</span>
          <div style={{ display: 'flex', gap: '5px' }}>
            {gasFilters.map(gas => {
              const isActive = selectedGas === gas;
              const color = neonColors[gas] || '#888';
              return (
                <button
                  key={gas}
                  onClick={() => toggleGas(gas)}
                  style={{
                    background: isActive ? `${color}22` : '#000',
                    color: isActive ? color : '#666',
                    border: isActive ? `1px solid ${color}` : '1px solid #333',
                    padding: '4px 12px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '0.8rem',
                    fontWeight: isActive ? 'bold' : 'normal',
                    transition: 'all 0.2s',
                    minWidth: '50px'
                  }}
                >
                  {gas}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Grupo Derecho: Fecha (Children) */}
      <div>
        {children}
      </div>

    </div>
  );
};

export default function Dashboard({ messages = [], connectionProps }) {
  const [selectedView, setSelectedView] = useState('status');
  const [selectedGas, setSelectedGas] = useState(null);
  const [selectedWapsi, setSelectedWapsi] = useState(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const gasFilters = ['CO', 'NO2', 'CO2', 'O2'];

  const uniqueWapsis = useMemo(() => {
    const ids = new Set(messages.map(m => getWapsiId(m.topic)));
    return Array.from(ids).filter(Boolean).sort();
  }, [messages]);

  const messagesByWapsi = useMemo(() => {
    if (!selectedWapsi) return messages;
    return messages.filter(m => getWapsiId(m.topic) === selectedWapsi);
  }, [messages, selectedWapsi]);

  const messagesByDate = useMemo(() => {
    if (startDate && endDate) {
      const start = new Date(startDate).getTime();
      const end = new Date(endDate).getTime();
      return messagesByWapsi.filter(m => {
        const ts = new Date(m.timestamp).getTime();
        return ts >= start && ts <= end;
      });
    }
    return null;
  }, [messagesByWapsi, startDate, endDate]);

  const toggleGas = (gas) => setSelectedGas(prev => prev === gas ? null : gas);
  const toggleWapsi = (wapsi) => setSelectedWapsi(prev => prev === wapsi ? null : wapsi);

  const renderContent = () => {
    switch (selectedView) {
      case 'config':
        return (
          <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ maxWidth: '600px', width: '100%' }}>
              <h2 style={{ color: '#fff', marginBottom: '30px', textAlign: 'center' }}>Configuración de Conexión</h2>
              <div style={{ background: '#111', padding: '30px', borderRadius: '16px', border: '1px solid #333', boxShadow: '0 4px 20px rgba(0,0,0,0.5)' }}>
                <div style={{ marginBottom: '20px' }}>
                  <h3 style={{ color: '#aaa', fontSize: '1rem', marginTop: 0 }}>Broker MQTT</h3>
                  <MQTTConnection
                    status={connectionProps.status}
                    connect={connectionProps.connect}
                    disconnect={connectionProps.disconnect}
                    error={connectionProps.error}
                    clientId={connectionProps.clientId}
                    isConnected={connectionProps.isConnected}
                  />
                </div>
                <div style={{ borderTop: '1px solid #333', paddingTop: '20px' }}>
                  <h3 style={{ color: '#aaa', fontSize: '1rem', marginTop: 0 }}>Suscripción</h3>
                  <TopicSubscription
                    topic={connectionProps.topic}
                    setTopic={connectionProps.setTopic}
                    onSubscribe={connectionProps.onSubscribe}
                    isConnected={connectionProps.isConnected}
                    subscribedTopic={connectionProps.subscribedTopic}
                  />
                </div>
              </div>
            </div>
          </div>
        );

      case 'status':
        return (
          // MODIFICADO: Usar flex column sin scroll por defecto para que SensorCards llene el espacio
          <div style={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <h2 style={{ color: '#fff', marginBottom: '10px', flexShrink: 0 }}>Estado General</h2>
            <div style={{ flex: 1, overflow: 'hidden' }}> {/* Contenedor flexible para las cartas */}
              <SensorCards
                messages={messagesByWapsi}
                selectedGas={selectedGas}
                onSelect={toggleGas}
              />
            </div>
          </div>
        );
      case 'chart':
        const chartData = messagesByDate || messagesByWapsi.slice(0, 100);
        return (
          <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <h2 style={{ color: '#fff', margin: 0 }}>Análisis</h2>
            </div>

            <FilterSection
              uniqueWapsis={uniqueWapsis}
              gasFilters={gasFilters}
              selectedWapsi={selectedWapsi}
              selectedGas={selectedGas}
              toggleWapsi={toggleWapsi}
              toggleGas={toggleGas}
            >
              <DateRangeControl
                startDate={startDate}
                endDate={endDate}
                onStartChange={setStartDate}
                onEndChange={setEndDate}
                onClear={() => { setStartDate(''); setEndDate(''); }}
              />
            </FilterSection>

            <div style={{ flex: 1, overflowY: 'auto' }}>
              {selectedGas ? (
                <div style={{ height: '100%', minHeight: '400px', background: '#0a0a0a', borderRadius: '16px', padding: '20px', border: '1px solid #222' }}>
                  <SensorChart2
                    messages={chartData}
                    selectedGas={selectedGas}
                  />
                </div>
              ) : (
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gridTemplateRows: '1fr 1fr',
                  gap: '15px',
                  height: '100%',
                  minHeight: '600px'
                }}>
                  {gasFilters.map(gas => (
                    <div key={gas} style={{ background: '#0a0a0a', borderRadius: '16px', padding: '15px', border: '1px solid #222', display: 'flex', flexDirection: 'column' }}>
                      <SensorChart2
                        messages={chartData}
                        selectedGas={gas}
                      />
                    </div>
                  ))}
                </div>
              )}
              {/* <div style={{ marginTop: '10px', color: '#666', fontSize: '0.8rem', textAlign: 'right' }}>
                {messagesByDate ? 'Modo Histórico' : 'Modo Tiempo Real (Últimos 100)'}
              </div> */}
            </div>
          </div>
        );
      case 'table':
        let tableData = messagesByDate || messagesByWapsi;
        if (selectedGas) {
          tableData = tableData.filter(m => getGasConfig(m.topic).label === selectedGas);
        }
        return (
          <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ color: '#fff', margin: 0 }}>Registro de Datos</h2>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <FilterSection
                uniqueWapsis={uniqueWapsis}
                gasFilters={gasFilters}
                selectedWapsi={selectedWapsi}
                selectedGas={selectedGas}
                toggleWapsi={toggleWapsi}
                toggleGas={toggleGas}
              >
                <DateRangeControl
                  startDate={startDate}
                  endDate={endDate}
                  onStartChange={setStartDate}
                  onEndChange={setEndDate}
                  onClear={() => { setStartDate(''); setEndDate(''); }}
                />
              </FilterSection>
            </div>

            <MessageTable messages={tableData} />
            <div style={{ marginTop: '5px', color: '#666', fontSize: '0.8rem', textAlign: 'right' }}>
              {messagesByDate || selectedWapsi || selectedGas ? `Mostrando ${tableData.length} registros filtrados` : `Total de registros: ${messages.length}`}
            </div>
          </div>
        );
      default:
        return <div>Seleccione una opción</div>;
    }
  };

  return (
    <div style={{
      display: 'flex',
      height: '100vh',
      width: '100vw',
      backgroundColor: '#000',
      color: '#fff',
      overflow: 'hidden'
    }}>
      <Sidebar
        selectedView={selectedView}
        onSelect={(viewId) => setSelectedView(viewId)}
      />
      <main style={{
        flex: 1,
        padding: '30px',
        overflow: 'hidden',
        position: 'relative'
      }}>
        {renderContent()}
      </main>
    </div>
  );
};