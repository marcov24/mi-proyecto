import { useState, useEffect } from "react";
import { MapContainer, TileLayer, useMap, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.heat";
import L from "leaflet";
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

const DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41]
});

// Icono personalizado para puntos de interés (más pequeño)
const InternetIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [20, 33],
  iconAnchor: [10, 33]
});

// Icono resaltado para punto seleccionado (más grande y diferente)
const HighlightedIcon = L.icon({
  iconUrl: 'data:image/svg+xml;base64,' + btoa(`
    <svg xmlns="http://www.w3.org/2000/svg" width="30" height="45" viewBox="0 0 30 45">
      <path fill="#FF0000" stroke="#FFFFFF" stroke-width="2" d="M15 0C8.925 0 4 4.925 4 11c0 8.25 11 24 11 24s11-15.75 11-24c0-6.075-4.925-11-11-11z"/>
      <circle cx="15" cy="11" r="5" fill="#FFFFFF"/>
    </svg>
  `),
  shadowUrl: iconShadow,
  iconSize: [30, 45],
  iconAnchor: [15, 45],
  popupAnchor: [0, -45]
});

L.Marker.prototype.options.icon = DefaultIcon;

declare global {
  interface Window {
    L: typeof L & {
      heatLayer: (points: [number, number, number][], options?: Record<string, unknown>) => L.Layer;
    };
  }
}


// Interfaz para los datos de señal
interface SignalData {
  latitude: number;
  longitude: number;
  dbm: number;
  technology: '5G/LTE' | '4G/LTE' | '3G/LTE';
  company: 'Miskimayo' | 'Marcobre';
  name: string; // Mantenemos name para compatibilidad visual por ahora
}

// Torres LTE iniciales (puntos específicos con señal fuerte)
const initialTowers = [
  { lat: 40.4160, lng: -3.7010, name: "Torre LTE 1", signal: 100 },
  { lat: 40.4180, lng: -3.7050, name: "Torre LTE 2", signal: 100 },
  { lat: 40.4210, lng: -3.7100, name: "Torre LTE 3", signal: 100 },
];

// Calcula la distancia mínima de un punto a las torres
const getMinDistanceToTowers = (lat: number, lng: number, towers: typeof initialTowers): number => {
  let minDistance = Infinity;
  towers.forEach(tower => {
    const dist = Math.sqrt(
      Math.pow(lat - tower.lat, 2) + Math.pow(lng - tower.lng, 2)
    );
    if (dist < minDistance) minDistance = dist;
  });
  return minDistance;
};

// Generador de datos falsos
const generateFakeData = (count: number): SignalData[] => {
  const technologies: ('5G/LTE' | '4G/LTE' | '3G/LTE')[] = ['5G/LTE', '4G/LTE', '3G/LTE'];
  const companies: ('Miskimayo' | 'Marcobre')[] = ['Miskimayo', 'Marcobre'];
  const data: SignalData[] = [];

  // Centro aproximado de las torres
  const centerLat = 40.4180;
  const centerLng = -3.7050;
  const radius = 0.008; // Radio de dispersión

  for (let i = 0; i < count; i++) {
    // Generar coordenadas aleatorias alrededor del centro
    const angle = Math.random() * 2 * Math.PI;
    const r = Math.sqrt(Math.random()) * radius; // Distribución uniforme en círculo
    const latitude = centerLat + r * Math.cos(angle);
    const longitude = centerLng + r * Math.sin(angle);

    // Calcular distancia a la torre más cercana para simular dBm realista
    const minDistance = getMinDistanceToTowers(latitude, longitude, initialTowers);
    // Mas cerca = mayor dBm (ej. -60), mas lejos = menor dBm (ej. -110)
    // Normalizar distancia: 0 a 0.01 aprox
    const normalizedDist = Math.min(minDistance / 0.01, 1);
    // dBm range: -50 (best) to -120 (worst)
    // Add some randomness
    const randomVar = (Math.random() * 10) - 5;
    const dbm = Math.round(-50 - (normalizedDist * 70) + randomVar);

    // Clamp dbm
    const finalDbm = Math.min(Math.max(dbm, -130), -40);

    data.push({
      latitude,
      longitude,
      dbm: finalDbm,
      technology: technologies[Math.floor(Math.random() * technologies.length)],
      company: companies[Math.floor(Math.random() * companies.length)],
      name: `Punto de Control ${i + 1}`
    });
  }
  return data;
};

// Generar los datos
const interestPoints: SignalData[] = generateFakeData(50);



// Genera datos de heatmap para puntos de interés basados en distancia a torres
// NOTA: Esta función usaba interestPoints con estructura antigua, pero interestPoints ahora es dinámica.
// Para el heatmap, podemos usar directamente los dBm de los puntos generados.


// Genera datos de intensidad de señal alrededor de las torres
const generateLteData = (towers: typeof initialTowers): [number, number, number][] => {
  const data: [number, number, number][] = [];

  towers.forEach(tower => {
    // Núcleo de alta intensidad - centro de la torre
    data.push([tower.lat, tower.lng, 1.0]);

    // Generar manchas difusas con distribución gaussiana
    const cloudPoints = 150; // Muchos puntos para efecto orgánico

    for (let i = 0; i < cloudPoints; i++) {
      const angle = Math.random() * 2 * Math.PI;
      // Distribución gaussiana para concentración cerca del centro
      const r1 = Math.random();
      const r2 = Math.random();
      const gaussianDist = Math.sqrt(-2 * Math.log(r1)) * Math.cos(2 * Math.PI * r2);
      const distance = Math.abs(gaussianDist) * 0.0015; // ~150m radio efectivo

      const lat = tower.lat + distance * Math.cos(angle);
      const lng = tower.lng + distance * Math.sin(angle);

      // Intensidad con decaimiento exponencial suave
      const normalizedDist = Math.min(distance / 0.003, 1.0);
      const intensity = Math.max(0.1, Math.pow(1.0 - normalizedDist, 2));

      data.push([lat, lng, intensity]);
    }
  });

  // Agregar puntos de interés con intensidad basada en distancia

  // Agregar puntos de interés con intensidad basada en dBm
  interestPoints.forEach(point => {
    // Normalizar dBm a intensidad 0.0 - 1.0 para el heatmap
    // dbm: -50 (fuerte) -> 1.0
    // dbm: -120 (dhebil) -> 0.0
    const intensity = Math.max(0, Math.min(1, (point.dbm + 120) / 70));
    data.push([point.latitude, point.longitude, intensity]);
  });

  console.log("Total puntos:", data.length);

  return data;
};

// Componente para controlar navegación del mapa
interface MapControllerProps {
  targetPoint: { lat: number; lng: number; name: string } | null;
  onNavigationComplete: () => void;
}

function MapController({ targetPoint, onNavigationComplete }: MapControllerProps) {
  const map = useMap();

  useEffect(() => {
    if (targetPoint) {
      console.log('Navegando a:', targetPoint.name);

      // Animar el mapa hacia el punto con flyTo (animación suave)
      map.flyTo([targetPoint.lat, targetPoint.lng], 18, {
        duration: 1.5, // 1.5 segundos de animación
        easeLinearity: 0.25
      });

      // Esperar a que termine la animación y luego limpiar el target
      setTimeout(() => {
        onNavigationComplete();
      }, 1600);
    }
  }, [targetPoint, map, onNavigationComplete]);

  return null;
}

interface HeatmapLayerProps {
  points: [number, number, number][];
};

function HeatmapLayer({ points }: HeatmapLayerProps) {
  const map = useMap();

  useEffect(() => {
    if (!map) return;

    // Elimina capas previas
    map.eachLayer((layer: L.Layer) => {
      if (layer.options && layer.options.pane === "overlayPane") {
        map.removeLayer(layer);
      }
    });

    // Configuración profesional tipo análisis indoor
    const heat = window.L.heatLayer(points, {
      radius: 70,           // Radio amplio para manchas difusas superpuestas
      blur: 45,             // Alto blur para interpolación gaussiana suave
      maxZoom: 17,          // Zoom máximo para el cálculo
      max: 1.0,             // Valor máximo de intensidad
      minOpacity: 0.4,      // Opacidad mínima para bordes orgánicos
      gradient: {           // Paleta profesional de señal
        // 0.0: '#0000ff',     // Azul - señal baja
        // 0.25: '#00ffff',    // Cian
        // 0.5: '#00ff00',     // Verde
        // 0.75: '#ffff00',    // Amarillo
        // 0.9: '#ff8800',     // Naranja
        // 1.0: '#ff0000'      // Rojo - señal alta

        0.0: 'red',     // Rojo - señal baja
        0.25: 'orange',    // Naranja
        0.5: 'yellow',     // Amarillo
        0.75: 'lime',    // Verde
        0.9: 'cyan',     // Cian
        1.0: 'blue'      // Azul - señal alta
      }
    }).addTo(map);

    return () => {
      map.removeLayer(heat);
    };
  }, [map, points]);

  return null;
}

export default function LteHeatMap() {
  const [showSidebar, setShowSidebar] = useState(false);
  const [lteTowers, setLteTowers] = useState(initialTowers);
  const [lteData, setLteData] = useState<[number, number, number][]>(() => generateLteData(initialTowers));
  const [selectedPointIndex, setSelectedPointIndex] = useState<number | null>(null);
  const [navigationTarget, setNavigationTarget] = useState<{ lat: number; lng: number; name: string } | null>(null);
  const [viewMode, setViewMode] = useState<'map' | 'table'>('map'); // Vista activa

  // Recalcular datos del heatmap cuando las torres cambien
  useEffect(() => {
    console.log('Recalculando heatmap con nuevas posiciones de torres...');
    const newData = generateLteData(lteTowers);
    setLteData(newData);
  }, [lteTowers]);

  // Manejar el arrastre de una torre
  const handleTowerDragEnd = (index: number, newLat: number, newLng: number) => {
    console.log(`Torre ${index + 1} movida a:`, newLat.toFixed(4), newLng.toFixed(4));
    const updatedTowers = [...lteTowers];
    updatedTowers[index] = {
      ...updatedTowers[index],
      lat: newLat,
      lng: newLng
    };
    setLteTowers(updatedTowers);
  };

  // Manejar clic en punto del sidebar
  const handlePointClick = (index: number) => {
    const point = interestPoints[index];
    console.log('Punto seleccionado:', point.name);
    setSelectedPointIndex(index);
    setNavigationTarget({ lat: point.latitude, lng: point.longitude, name: point.name });
    // Opcionalmente cerrar el sidebar en móviles
    // setShowSidebar(false);
  };

  // Limpiar navegación cuando termine
  const handleNavigationComplete = () => {
    setNavigationTarget(null);
  };

  // Cambiar a vista de tabla
  const handleShowTable = () => {
    setViewMode('table');
    setShowSidebar(false);
  };

  // Volver a vista de mapa
  const handleBackToMap = () => {
    setViewMode('map');
  };

  // Cerrar sidebar al hacer clic fuera
  const handleOverlayClick = () => {
    setShowSidebar(false);
  };

  // Si está en modo tabla, mostrar vista de tabla completa
  if (viewMode === 'table') {
    return (
      <div style={{
        width: '100vw',
        height: '100vh',
        backgroundColor: '#f5f5f5',
        overflow: 'auto',
        display: 'flex',
        flexDirection: 'column'
      }}>
        {/* Header de la tabla */}
        <div style={{
          backgroundColor: '#4CAF50',
          color: 'white',
          padding: '20px 30px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          position: 'sticky',
          top: 0,
          zIndex: 10
        }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '28px', fontWeight: 'bold' }}>Tabla de Datos de Señal</h1>
            <p style={{ margin: '5px 0 0 0', fontSize: '14px', opacity: 0.9 }}>
              {interestPoints.length} puntos registrados en el sistema
            </p>
          </div>
          <button
            onClick={handleBackToMap}
            style={{
              backgroundColor: 'white',
              color: '#4CAF50',
              border: 'none',
              padding: '12px 24px',
              borderRadius: '8px',
              fontSize: '16px',
              fontWeight: 'bold',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              transition: 'all 0.2s',
              boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#f0f0f0';
              e.currentTarget.style.transform = 'scale(1.05)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'white';
              e.currentTarget.style.transform = 'scale(1)';
            }}
          >
            ← Volver al Mapa
          </button>
        </div>

        {/* Contenedor de la tabla */}
        <div style={{
          flex: 1,
          padding: '30px',
          display: 'flex',
          justifyContent: 'center'
        }}>
          <div style={{
            width: '100%',
            maxWidth: '1400px',
            backgroundColor: 'white',
            borderRadius: '12px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
            overflow: 'hidden'
          }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '14px'
              }}>
                <thead>
                  <tr style={{ backgroundColor: '#f8f9fa' }}>
                    <th style={{
                      padding: '16px 20px',
                      textAlign: 'left',
                      fontWeight: 'bold',
                      color: '#333',
                      borderBottom: '3px solid #4CAF50',
                      fontSize: '15px'
                    }}>
                      #
                    </th>
                    <th style={{
                      padding: '16px 20px',
                      textAlign: 'left',
                      fontWeight: 'bold',
                      color: '#333',
                      borderBottom: '3px solid #4CAF50',
                      fontSize: '15px'
                    }}>
                      Empresa
                    </th>
                    <th style={{
                      padding: '16px 20px',
                      textAlign: 'left',
                      fontWeight: 'bold',
                      color: '#333',
                      borderBottom: '3px solid #4CAF50',
                      fontSize: '15px'
                    }}>
                      Tecnología
                    </th>
                    <th style={{
                      padding: '16px 20px',
                      textAlign: 'center',
                      fontWeight: 'bold',
                      color: '#333',
                      borderBottom: '3px solid #4CAF50',
                      fontSize: '15px'
                    }}>
                      Coordenadas
                    </th>
                    <th style={{
                      padding: '16px 20px',
                      textAlign: 'center',
                      fontWeight: 'bold',
                      color: '#333',
                      borderBottom: '3px solid #4CAF50',
                      fontSize: '15px'
                    }}>
                      dBm (Señal)
                    </th>
                    <th style={{
                      padding: '16px 20px',
                      textAlign: 'center',
                      fontWeight: 'bold',
                      color: '#333',
                      borderBottom: '3px solid #4CAF50',
                      fontSize: '15px'
                    }}>
                      Hora
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {interestPoints.map((point, idx) => {
                    const intensity = Math.max(0, Math.min(1, (point.dbm + 120) / 70));

                    // Generar hora de registro simulada
                    const registroDate = new Date();
                    registroDate.setHours(registroDate.getHours() - (interestPoints.length - idx));
                    const horaRegistro = registroDate.toLocaleString('es-ES', {
                      hour: '2-digit',
                      minute: '2-digit',
                      day: '2-digit',
                      month: '2-digit'
                    });

                    // Determinar color basado en intensidad
                    let intensityColor = '';
                    let intensityLabel = '';
                    if (intensity >= 0.8) {
                      intensityColor = '#0066ff';
                      intensityLabel = 'Excelente';
                    } else if (intensity >= 0.6) {
                      intensityColor = '#00bcd4';
                      intensityLabel = 'Buena';
                    } else if (intensity >= 0.4) {
                      intensityColor = '#4caf50';
                      intensityLabel = 'Media';
                    } else if (intensity >= 0.2) {
                      intensityColor = '#ff9800';
                      intensityLabel = 'Baja';
                    } else {
                      intensityColor = '#f44336';
                      intensityLabel = 'Muy Baja';
                    }

                    return (
                      <tr
                        key={idx}
                        style={{
                          backgroundColor: idx % 2 === 0 ? 'white' : '#f9f9f9',
                          transition: 'background-color 0.2s'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = '#e3f2fd';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = idx % 2 === 0 ? 'white' : '#f9f9f9';
                        }}
                      >
                        <td style={{
                          padding: '16px 20px',
                          borderBottom: '1px solid #dee2e6',
                          fontWeight: 'bold',
                          color: '#666'
                        }}>
                          {idx + 1}
                        </td>
                        <td style={{
                          padding: '16px 20px',
                          borderBottom: '1px solid #dee2e6',
                          fontWeight: '500',
                          color: '#333'
                        }}>
                          {point.name}
                        </td>
                        <td style={{
                          padding: '16px 20px',
                          borderBottom: '1px solid #dee2e6',
                          textAlign: 'center',
                          fontSize: '13px',
                          color: '#666',
                          fontFamily: 'monospace'
                        }}>
                          {point.latitude.toFixed(4)}, {point.longitude.toFixed(4)}
                        </td>
                        <td style={{
                          padding: '16px 20px',
                          borderBottom: '1px solid #dee2e6',
                          textAlign: 'center'
                        }}>
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', width: '100%', justifyContent: 'center' }}>
                              <div style={{
                                width: '100px',
                                height: '10px',
                                backgroundColor: '#e0e0e0',
                                borderRadius: '5px',
                                overflow: 'hidden'
                              }}>
                                <div style={{
                                  width: `${intensity * 100}%`,
                                  height: '100%',
                                  backgroundColor: intensityColor,
                                  transition: 'width 0.3s'
                                }}></div>
                              </div>
                              <span style={{
                                fontWeight: 'bold',
                                color: intensityColor,
                                fontSize: '14px',
                                minWidth: '70px',
                                textAlign: 'right'
                              }}>
                                {point.dbm} dBm
                              </span>
                            </div>
                            <span style={{
                              fontSize: '11px',
                              color: intensityColor,
                              fontWeight: 'bold',
                              padding: '3px 10px',
                              backgroundColor: intensityColor + '20',
                              borderRadius: '12px'
                            }}>
                              {intensityLabel}
                            </span>
                          </div>
                        </td>
                        <td style={{
                          padding: '16px 20px',
                          borderBottom: '1px solid #dee2e6',
                          textAlign: 'center',
                          color: '#666',
                          fontSize: '13px'
                        }}>
                          {horaRegistro}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Footer de la tabla con estadísticas */}
            <div style={{
              padding: '20px 30px',
              backgroundColor: '#f8f9fa',
              borderTop: '2px solid #dee2e6',
              display: 'flex',
              justifyContent: 'space-around',
              gap: '20px'
            }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#4CAF50' }}>
                  {interestPoints.length}
                </div>
                <div style={{ fontSize: '13px', color: '#666', marginTop: '5px' }}>Total de Puntos</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#2196F3' }}>
                  {lteTowers.length}
                </div>
                <div style={{ fontSize: '13px', color: '#666', marginTop: '5px' }}>Torres LTE</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#FF9800' }}>
                  {Math.round((interestPoints.reduce((acc, p) => {
                    const d = getMinDistanceToTowers(p.latitude, p.longitude, lteTowers);
                    // const i = Math.max(0.15, Math.pow(1.0 - Math.min(d / 0.008, 1.0), 2));
                    const i = Math.pow(1.0 - Math.min(d / 0.008, 1.0), 2);
                    return acc + i;
                  }, 0) / interestPoints.length) * 100)}%
                </div>
                <div style={{ fontSize: '13px', color: '#666', marginTop: '5px' }}>Intensidad Promedio</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Vista de mapa (por defecto)
  return (
    <>
      <MapContainer center={[40.4180, -3.7050]} zoom={16} style={{ height: "100vh", width: "100vw" }}>
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; OpenStreetMap contributors'
        />
        <MapController targetPoint={navigationTarget} onNavigationComplete={handleNavigationComplete} />
        <HeatmapLayer points={lteData} />

        {/* Marcadores para las torres LTE - ARRASTRABLES */}
        {lteTowers.map((tower, idx) => (
          <Marker
            key={`tower-${idx}`}
            position={[tower.lat, tower.lng]}
            draggable={true}
            eventHandlers={{
              dragend: (e) => {
                const marker = e.target;
                const position = marker.getLatLng();
                handleTowerDragEnd(idx, position.lat, position.lng);
              }
            }}
          >
            <Popup>
              <strong>{tower.name}</strong><br />
              Tipo: Torre LTE (Arrastrable 🖱️)<br />
              Intensidad de señal: {tower.signal}%<br />
              <em style={{ fontSize: '11px', color: '#666' }}>Arrastra para cambiar posición</em>
            </Popup>
          </Marker>
        ))}

        {/* Marcadores para puntos de interés */}
        {/* Marcadores para puntos de interés */}
        {interestPoints.map((point, idx) => {
          const isSelected = selectedPointIndex === idx;
          return (
            <Marker
              key={`point-${idx}`}
              position={[point.latitude, point.longitude]}
              icon={isSelected ? HighlightedIcon : InternetIcon}
              eventHandlers={{
                click: () => {
                  setSelectedPointIndex(idx);
                }
              }}
            >
              <Popup autoClose={false} closeOnClick={false}>
                <strong>{point.name}</strong><br />
                Empresa: {point.company}<br />
                Tecnología: {point.technology}<br />
                Señal: {point.dbm} dBm<br />
                Distancia a torre más cercana: {(getMinDistanceToTowers(point.latitude, point.longitude, lteTowers) * 111).toFixed(2)} km
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {/* Panel flotante superior derecho con lista de puntos */}
      <div style={{
        position: 'absolute',
        top: '20px',
        right: '20px',
        width: '350px',
        maxHeight: '85vh',
        backgroundColor: 'white',
        borderRadius: '12px',
        boxShadow: '0 4px 16px rgba(0,0,0,0.25)',
        zIndex: 1000,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column'
      }}>
        {/* Header del panel */}
        <div style={{
          padding: '16px 20px',
          backgroundColor: '#4CAF50',
          color: 'white',
          borderTopLeftRadius: '12px',
          borderTopRightRadius: '12px'
        }}>
          <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 'bold' }}>Puntos de Interés</h3>
          <p style={{ margin: '5px 0 0 0', fontSize: '12px', opacity: 0.9 }}>
            {interestPoints.length} ubicaciones registradas
          </p>
        </div>

        {/* Lista de puntos con scroll */}
        <div style={{
          flex: 1,
          overflowY: 'auto',
          padding: '15px',
          backgroundColor: '#f9f9f9'
        }}>
          {interestPoints.map((point, idx) => {
            const distance = getMinDistanceToTowers(point.latitude, point.longitude, lteTowers);
            const distanceKm = (distance * 111).toFixed(2);
            const intensity = Math.max(0, Math.min(1, (point.dbm + 120) / 70));
            const isSelected = selectedPointIndex === idx;

            // Determinar color y estado basado en intensidad
            let statusColor = '';
            let statusText = '';
            let statusBg = '';
            if (intensity >= 0.8) {
              statusColor = '#0066ff';
              statusBg = '#e3f2fd';
              statusText = 'Excelente';
            } else if (intensity >= 0.6) {
              statusColor = '#00bcd4';
              statusBg = '#e0f7fa';
              statusText = 'Buena';
            } else if (intensity >= 0.4) {
              statusColor = '#4caf50';
              statusBg = '#e8f5e9';
              statusText = 'Media';
            } else if (intensity >= 0.2) {
              statusColor = '#ff9800';
              statusBg = '#fff3e0';
              statusText = 'Baja';
            } else {
              statusColor = '#f44336';
              statusBg = '#ffebee';
              statusText = 'Muy Baja';
            }

            return (
              <div
                key={idx}
                onClick={() => handlePointClick(idx)}
                style={{
                  padding: '12px',
                  marginBottom: '10px',
                  backgroundColor: isSelected ? '#fff8e1' : 'white',
                  borderRadius: '10px',
                  borderLeft: `4px solid ${statusColor}`,
                  boxShadow: isSelected ? '0 4px 12px rgba(255,152,0,0.3)' : '0 2px 6px rgba(0,0,0,0.08)',
                  transition: 'all 0.2s ease',
                  cursor: 'pointer',
                  transform: isSelected ? 'scale(1.02)' : 'scale(1)'
                }}
                onMouseEnter={(e) => {
                  if (!isSelected) {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0 3px 10px rgba(0,0,0,0.15)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isSelected) {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 2px 6px rgba(0,0,0,0.08)';
                  }
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                  <h4 style={{
                    margin: 0,
                    fontSize: '14px',
                    fontWeight: '600',
                    color: '#333',
                    flex: 1
                  }}>
                    {point.name}
                  </h4>
                  <span style={{
                    backgroundColor: statusBg,
                    color: statusColor,
                    padding: '3px 10px',
                    borderRadius: '12px',
                    fontSize: '10px',
                    fontWeight: 'bold',
                    whiteSpace: 'nowrap',
                    marginLeft: '8px'
                  }}>
                    {statusText}
                  </span>
                </div>

                <div style={{ fontSize: '11px', color: '#666', lineHeight: '1.6' }}>
                  <div style={{ display: 'flex', alignItems: 'center', marginBottom: '4px' }}>
                    <span style={{ marginRight: '6px' }}>📍</span>
                    <span>{point.latitude.toFixed(4)}, {point.longitude.toFixed(4)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      <span style={{ marginRight: '6px' }}>📡</span>
                      <span>Señal: <strong>{point.dbm} dBm</strong></span>
                    </div>
                    <span style={{ fontSize: '10px', color: '#999' }}>📏 {distanceKm} km</span>
                  </div>
                  <div style={{ marginTop: '2px', display: 'flex', gap: '5px' }}>
                    <span style={{ fontSize: '10px', background: '#eee', padding: '1px 4px', borderRadius: '4px' }}>{point.company}</span>
                    <span style={{ fontSize: '10px', background: '#eee', padding: '1px 4px', borderRadius: '4px' }}>{point.technology}</span>
                  </div>
                </div>

                {/* Mini barra de progreso */}
                <div style={{
                  marginTop: '8px',
                  height: '4px',
                  backgroundColor: '#e0e0e0',
                  borderRadius: '2px',
                  overflow: 'hidden'
                }}>
                  <div style={{
                    height: '100%',
                    width: `${intensity * 100}%`,
                    backgroundColor: statusColor,
                    transition: 'width 0.3s ease'
                  }}></div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer del panel con resumen */}
        <div style={{
          padding: '12px 15px',
          backgroundColor: 'white',
          borderTop: '1px solid #e0e0e0',
          borderBottomLeftRadius: '12px',
          borderBottomRightRadius: '12px',
          fontSize: '11px',
          color: '#666',
          display: 'flex',
          justifyContent: 'space-around',
          textAlign: 'center'
        }}>
          <div>
            <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#4CAF50' }}>
              {lteTowers.length}
            </div>
            <div>Torres</div>
          </div>
          <div>
            <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#2196F3' }}>
              {interestPoints.length}
            </div>
            <div>Puntos</div>
          </div>
          <div>
            <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#FF9800' }}>
              {Math.round((interestPoints.reduce((acc, p) => {
                const d = getMinDistanceToTowers(p.lat, p.lng, lteTowers);
                // const i = Math.max(0.15, Math.pow(1.0 - Math.min(d / 0.008, 1.0), 2));
                const i = Math.pow(1.0 - Math.min(d / 0.008, 1.0), 2);
                return acc + i;
              }, 0) / interestPoints.length) * 100)}%
            </div>
            <div>Promedio</div>
          </div>
        </div>
      </div>

      {/* Botón hamburguesa */}
      <button
        onClick={() => setShowSidebar(true)}
        style={{
          position: 'absolute',
          top: '20px',
          left: '20px',
          width: '50px',
          height: '50px',
          backgroundColor: 'white',
          border: 'none',
          borderRadius: '10px',
          cursor: 'pointer',
          zIndex: 1000,
          boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '5px',
          transition: 'transform 0.2s, box-shadow 0.2s',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'scale(1.05)';
          e.currentTarget.style.boxShadow = '0 6px 16px rgba(0,0,0,0.3)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'scale(1)';
          e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.2)';
        }}
      >
        <div style={{ width: '24px', height: '3px', backgroundColor: '#4CAF50', borderRadius: '2px' }}></div>
        <div style={{ width: '24px', height: '3px', backgroundColor: '#4CAF50', borderRadius: '2px' }}></div>
        <div style={{ width: '24px', height: '3px', backgroundColor: '#4CAF50', borderRadius: '2px' }}></div>
      </button>

      {/* Overlay oscuro */}
      {showSidebar && (
        <div
          onClick={handleOverlayClick}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            zIndex: 1100,
            animation: 'fadeIn 0.3s ease-out',
          }}
        />
      )}

      {/* Sidebar desplegable */}
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: showSidebar ? 0 : '-400px',
          width: '380px',
          height: '100vh',
          backgroundColor: 'white',
          zIndex: 1200,
          boxShadow: '4px 0 12px rgba(0,0,0,0.3)',
          transition: 'left 0.3s ease-out',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}
      >
        {/* Header del sidebar */}
        <div style={{
          padding: '20px',
          backgroundColor: '#4CAF50',
          color: 'white',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '22px', fontWeight: 'bold' }}>Menú Principal</h2>
              <p style={{ margin: '5px 0 0 0', fontSize: '12px', opacity: 0.9 }}>
                Opciones de visualización
              </p>
            </div>
            <button
              onClick={() => setShowSidebar(false)}
              style={{
                background: 'rgba(255,255,255,0.2)',
                border: 'none',
                color: 'white',
                fontSize: '28px',
                cursor: 'pointer',
                padding: '0',
                width: '40px',
                height: '40px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '8px',
                transition: 'background 0.2s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.3)'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.2)'}
            >
              ×
            </button>
          </div>

          {/* Menú de opciones */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button
              onClick={handleShowTable}
              style={{
                width: '100%',
                padding: '14px 20px',
                backgroundColor: 'white',
                color: '#4CAF50',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '16px',
                fontWeight: 'bold',
                transition: 'all 0.2s',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#f0f0f0';
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 4px 8px rgba(0,0,0,0.2)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'white';
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 2px 4px rgba(0,0,0,0.1)';
              }}
            >
              {/* <span style={{ fontSize: '20px' }}>📊</span> */}
              <span>Ver Tabla de Datos</span>
            </button>
          </div>
        </div>
      </div>

      {/* Estilos para animación */}
      <style>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
      `}</style>
    </>
  );
}