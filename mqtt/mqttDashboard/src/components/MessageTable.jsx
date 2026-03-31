import React from 'react';
import { formatTimestamp } from '../utils/dashboardHelpers';

export default function MessageTable({ messages }) {
    return (
        <div style={{ background: '#0a0a0a', borderRadius: 16, border: '1px solid #222', height: '100%', overflowY: 'auto', padding: '20px' }}>
            <h3 style={{ color: '#fff', marginTop: 0 }}>Registro de Datos</h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', color: '#888' }}>
                <thead>
                    <tr style={{ borderBottom: '1px solid #333', textAlign: 'left' }}>
                        <th style={{ padding: 12 }}>Tópico</th>
                        <th style={{ padding: 12 }}>Fecha/Hora</th>
                        <th style={{ padding: 12 }}>Valor</th>
                    </tr>
                </thead>
                <tbody>
                    {messages.slice(0, 50).map((msg, i) => (
                        <tr key={i} style={{ borderBottom: '1px solid #111' }}>
                            <td style={{ padding: 12, fontSize: '0.75rem', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {msg.topic}
                            </td>
                            <td style={{ padding: 12, fontSize: '0.85rem' }}>{formatTimestamp(msg.timestamp)}</td>
                            <td style={{ padding: 12, color: '#fff', fontWeight: 'bold' }}>{msg.valor}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};
