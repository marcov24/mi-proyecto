import React from 'react';

export default function DateRangeControl({ startDate, endDate, onStartChange, onEndChange, onClear }) {
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: '#151515', padding: '10px', borderRadius: '12px', width: 'fit-content' }}>
            <span style={{ color: '#aaa', fontSize: '0.9rem' }}>Rango:</span>
            <input
                type="datetime-local"
                value={startDate}
                onChange={(e) => onStartChange(e.target.value)}
                style={{
                    background: '#0a0a0a',
                    color: '#fff',
                    border: '1px solid #333',
                    borderRadius: '6px',
                    padding: '5px 10px',
                    colorScheme: 'dark',
                    fontFamily: 'inherit'
                }}
            />
            <span style={{ color: '#666' }}>—</span>
            <input
                type="datetime-local"
                value={endDate}
                onChange={(e) => onEndChange(e.target.value)}
                style={{
                    background: '#0a0a0a',
                    color: '#fff',
                    border: '1px solid #333',
                    borderRadius: '6px',
                    padding: '5px 10px',
                    colorScheme: 'dark',
                    fontFamily: 'inherit'
                }}
            />
            {(startDate || endDate) && (
                <button
                    onClick={onClear}
                    style={{
                        background: '#333',
                        color: '#fff',
                        border: 'none',
                        borderRadius: '50%',
                        width: '24px',
                        height: '24px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginLeft: '10px'
                    }}
                    title="Limpiar fechas (Volver a Tiempo Real)"
                >
                    ✕
                </button>
            )}
        </div>
    );
}
