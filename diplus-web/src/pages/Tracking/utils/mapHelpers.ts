import L from "leaflet";

export const createArrowIcon = (angle: number) => {
  return L.divIcon({
    html: `
      <div style="
        width: 0;
        height: 0;
        border-left: 4px solid transparent;
        border-right: 4px solid transparent;
        border-bottom: 8px solid #2563eb;
        transform: rotate(${angle}deg);
        filter: drop-shadow(1px 1px 2px rgba(0,0,0,0.8));
      "></div>
    `,
    className: 'arrow-icon',
    iconSize: [8, 8],
    iconAnchor: [4, 8]
  });
};

export const calculateCenter = (coords: [number, number][], type?: string): [number, number] => {
  if (coords.length === 0) return [0, 0];
  
  if (type === 'polyline') {
    // Para polilíneas, usar el punto medio de la línea
    const middleIndex = Math.floor(coords.length / 2);
    if (coords.length % 2 === 0) {
      // Si es par, promediar los dos puntos del medio
      const point1 = coords[middleIndex - 1];
      const point2 = coords[middleIndex];
      return [(point1[0] + point2[0]) / 2, (point1[1] + point2[1]) / 2];
    } else {
      // Si es impar, usar el punto exacto del medio
      return coords[middleIndex];
    }
  }
  
  // Para polígonos, calcular el centroide pero ajustado para estar más en el centro visual
  const minLat = Math.min(...coords.map(c => c[0]));
  const maxLat = Math.max(...coords.map(c => c[0]));
  const minLng = Math.min(...coords.map(c => c[1]));
  const maxLng = Math.max(...coords.map(c => c[1]));
  
  // Usar el centro del bounding box para mayor precisión visual
  return [(minLat + maxLat) / 2, (minLng + maxLng) / 2];
};

export const createLabelIcon = (name: string, type: string) => {
  const bgColor = type === 'polyline' ? 'rgba(255, 219, 88, 0.9)' : 'rgba(59, 130, 246, 0.9)';
  return L.divIcon({
    html: `
      <div style="
        background: ${bgColor};
        color: white;
        padding: 2px 6px;
        border-radius: 4px;
        font-size: 11px;
        font-weight: bold;
        white-space: nowrap;
        box-shadow: 0 2px 4px rgba(0,0,0,0.3);
        border: 1px solid rgba(255,255,255,0.3);
      ">
        ${name}
      </div>
    `,
    className: 'geofence-label',
    iconSize: [0, 0],
    iconAnchor: [0, 0]
  });
};

export const calculateAngle = (point1: [number, number], point2: [number, number]) => {
  const deltaY = point2[0] - point1[0]; // diferencia en latitud  
  const deltaX = point2[1] - point1[1]; // diferencia en longitud
  const angleRad = Math.atan2(deltaX, deltaY);
  let angle = (angleRad * 180 / Math.PI);

  if (angle < 0) {
    angle += 360;
  }

  return angle;
};

export const generateGeofenceName = (coords: [number, number][]) => {
  if (coords.length === 0) return 'Área';
  const centerLat = coords.reduce((sum, coord) => sum + coord[0], 0) / coords.length;
  const centerLng = coords.reduce((sum, coord) => sum + coord[1], 0) / coords.length;
  
  const latDirection = centerLat > 0 ? 'Norte' : 'Sur';
  const lngDirection = centerLng > 0 ? 'Este' : 'Oeste';
  const latInt = Math.abs(Math.floor(centerLat * 1000) % 1000);
  const lngInt = Math.abs(Math.floor(centerLng * 1000) % 1000);
  
  return `Área ${latDirection.charAt(0)}${latInt}-${lngDirection.charAt(0)}${lngInt}`;
};

export const geofenceColors = ['#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6', '#06B6D4', '#F97316', '#84CC16', '#EC4899', '#6366F1'];