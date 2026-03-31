import { useState } from 'react';
import { IoIosSettings, IoIosStats, IoIosAnalytics, IoIosList } from "react-icons/io";

export default function Sidebar({ selectedView, onSelect }) {
    const [isCollapsed, setIsCollapsed] = useState(false);

    const mainItems = [
        { id: 'status', label: 'Estado del Sensor', icon: IoIosStats },
        { id: 'chart', label: 'Gráfico Tiempo Real', icon: IoIosAnalytics },
        { id: 'table', label: 'Tabla de Datos', icon: IoIosList },
    ];

    // Items que van al final (abajo)
    const bottomItems = [
        { id: 'config', label: 'Configuración', icon: IoIosSettings },
    ];

    const renderItem = (item) => {
        const isActive = selectedView === item.id;
        return (
            <div
                key={item.id}
                onClick={() => onSelect(item.id)}
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    padding: '12px 20px',
                    cursor: 'pointer',
                    background: isActive ? 'linear-gradient(90deg, #00ff7f22, transparent)' : 'transparent',
                    borderLeft: isActive ? '4px solid #00ff7f' : '4px solid transparent',
                    color: isActive ? '#fff' : '#888',
                    transition: 'all 0.2s',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden'
                }}
                onMouseEnter={(e) => {
                    if (!isActive) e.currentTarget.style.color = '#ccc';
                }}
                onMouseLeave={(e) => {
                    if (!isActive) e.currentTarget.style.color = '#888';
                }}
            >
                <span style={{ marginRight: '15px', fontSize: '1.2rem' }}>
                    {typeof item.icon === 'string' ? item.icon : <item.icon />}
                </span>
                <span style={{
                    opacity: isCollapsed ? 0 : 1,
                    transition: 'opacity 0.2s',
                    fontWeight: isActive ? 600 : 400
                }}>
                    {item.label}
                </span>
            </div>
        );
    };

    return (
        <div style={{
            width: isCollapsed ? '60px' : '250px',
            background: '#0a0a0a',
            borderRight: '1px solid #222',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            transition: 'width 0.3s ease',
            padding: '20px 0',
            boxSizing: 'border-box'
        }}>
            {/* Header / Toggle */}
            <div
                onClick={() => setIsCollapsed(!isCollapsed)}
                style={{
                    padding: '0 20px',
                    marginBottom: '40px',
                    cursor: 'pointer',
                    color: '#00ff7f',
                    fontWeight: 'bold',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden'
                }}
            >
                {isCollapsed ? 'M' : 'MQTT DASHBOARD'}
            </div>

            {/* Menu Items Principales (Arriba) */}
            <nav style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {mainItems.map(renderItem)}
            </nav>

            {/* Espaciador Flexible */}
            <div style={{ flex: 1 }}></div>

            {/* Menu Items Inferiores (Configuración) */}
            <nav style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '10px' }}>
                <div style={{ height: '1px', background: '#222', margin: '0 20px 10px 20px' }}></div>
                {bottomItems.map(renderItem)}
            </nav>

            {/* <div style={{ padding: '20px', color: '#444', fontSize: '0.8rem', textAlign: 'center' }}>
                {!isCollapsed && 'v1.0.0'}
            </div> */}
        </div>
    );
}
