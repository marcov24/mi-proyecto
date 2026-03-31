import React from 'react';

export default function TopicSubscription({ topic, setTopic, onSubscribe, isConnected, subscribedTopic }) {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      gap: '15px'
    }}>
      <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
        <input
          type="text"
          value={topic}
          onChange={e => setTopic(e.target.value)}
          placeholder="Ej: julcani/# o yumpag_chacua/#"
          disabled={!isConnected}
          style={{
            flex: 1,
            padding: '12px 16px',
            background: '#000',
            border: '1px solid #333',
            borderRadius: '8px',
            color: '#fff',
            outline: 'none',
            fontSize: '1rem',
            transition: 'border-color 0.3s'
          }}
          onFocus={(e) => e.target.style.borderColor = '#00ff7f'}
          onBlur={(e) => e.target.style.borderColor = '#333'}
        />
        <button
          onClick={() => onSubscribe(topic)}
          disabled={!isConnected || !topic}
          style={{
            background: (!isConnected || !topic) ? '#1a1a1a' : '#00d1ff22',
            color: (!isConnected || !topic) ? '#555' : '#00d1ff',
            border: `1px solid ${(!isConnected || !topic) ? '#333' : '#00d1ff'}`,
            borderRadius: '8px',
            padding: '12px 24px',
            cursor: (!isConnected || !topic) ? 'not-allowed' : 'pointer',
            fontWeight: 'bold',
            transition: 'all 0.3s',
            textTransform: 'uppercase',
            fontSize: '0.9rem'
          }}
        >
          Suscribirse
        </button>
      </div>

      {subscribedTopic && (
        <div style={{
          marginTop: '10px',
          background: '#00d1ff11',
          borderLeft: '4px solid #00d1ff',
          padding: '15px',
          borderRadius: '0 8px 8px 0',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <div style={{ fontSize: '0.8rem', color: '#00d1ff', marginBottom: '4px' }}>SUSCRIPCIÓN ACTIVA</div>
            <div style={{ fontSize: '1.1rem', color: '#fff', fontWeight: '500', fontFamily: 'monospace' }}>
              {subscribedTopic}
            </div>
          </div>

          <button
            onClick={() => {
              if (typeof window.onUnsubscribeTopic === 'function') window.onUnsubscribeTopic();
            }}
            style={{
              background: 'transparent',
              color: '#ff453a',
              border: '1px solid #ff453a',
              borderRadius: '6px',
              padding: '6px 16px',
              cursor: 'pointer',
              fontSize: '0.8rem',
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => { e.target.style.background = '#ff453a'; e.target.style.color = '#fff'; }}
            onMouseLeave={(e) => { e.target.style.background = 'transparent'; e.target.style.color = '#ff453a'; }}
          >
            Cancelar
          </button>
        </div>
      )}
    </div>
  );
}
