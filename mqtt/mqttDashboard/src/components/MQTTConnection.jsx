import React from 'react';

const statusColors = {
  conectado: '#00ff7f',    // Neon Green
  desconectado: '#ff453a', // Neon Red
  error: '#ff9800',        // Orange
};

export default function MQTTConnection({ status, connect, disconnect, error, clientId, isConnected }) {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      gap: '15px'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '20px' }}>
        <div>
          <div style={{ fontSize: '0.9rem', color: '#888' }}>ESTADO DE CONEXIÓN</div>
          <div style={{ fontSize: '1.2rem', color: statusColors[status] || '#fff', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '1px' }}>
            {status}
          </div>
          <div style={{ fontSize: '0.8rem', color: '#666', marginTop: '4px' }}>
            ID: <span style={{ fontFamily: 'monospace', color: '#aaa' }}>{clientId || '---'}</span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={connect}
            disabled={isConnected}
            style={{
              background: isConnected ? '#1a1a1a' : '#00ff7f22',
              color: isConnected ? '#555' : '#00ff7f',
              border: `1px solid ${isConnected ? '#333' : '#00ff7f'}`,
              padding: '10px 24px',
              borderRadius: '8px',
              cursor: isConnected ? 'not-allowed' : 'pointer',
              fontWeight: 'bold',
              transition: 'all 0.3s',
              outline: 'none',
              textTransform: 'uppercase',
              fontSize: '0.9rem'
            }}
          >
            Conectar
          </button>

          <button
            onClick={disconnect}
            disabled={!isConnected}
            style={{
              background: !isConnected ? '#1a1a1a' : '#ff453a22',
              color: !isConnected ? '#555' : '#ff453a',
              border: `1px solid ${!isConnected ? '#333' : '#ff453a'}`,
              padding: '10px 24px',
              borderRadius: '8px',
              cursor: !isConnected ? 'not-allowed' : 'pointer',
              fontWeight: 'bold',
              transition: 'all 0.3s',
              outline: 'none',
              textTransform: 'uppercase',
              fontSize: '0.9rem'
            }}
          >
            Desconectar
          </button>
        </div>
      </div>

      {error && (
        <div style={{
          background: '#ff453a22',
          border: '1px solid #ff453a44',
          color: '#ff453a',
          padding: '12px',
          borderRadius: '8px',
          fontSize: '0.9rem',
          display: 'flex',
          alignItems: 'center',
          gap: '10px'
        }}>
          ⚠️ {error}
        </div>
      )}
    </div>
  );
}
