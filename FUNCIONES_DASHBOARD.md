# ResumeGroup
Este cuadro contiene a todas las unidades mostrando sus detalles (Unidad, Distancia(km), Distancia(m), Aparcamiento(min), Aparcamiento(formato hora), Hora del motor (min), Hora del motor (formato hora), Combustible, Velocidad promedio, Velocidad máxima)
**Funciones internas:**

```ts


import type { TraceData } from './resumeGuardia';

interface ResumeGroupProps {
  data: TraceData[];
}

export const ResumeGroup = ({ data = [] }: ResumeGroupProps) => {
  const Units = [...new Set(data.map((item) => item.unit))];

  const getDistanceFromLatLonInKm = (lat1, lon1, lat2, lon2) => {
    const R = 6371;
    const dLat = deg2rad(lat2 - lat1);
    const dLon = deg2rad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const d = R * c;
    return d;
  };
  const deg2rad = (deg) => {
    return deg * (Math.PI / 180);
  };

  const formatDuration = (ms) => {
    if (!ms || ms < 0) return "00:00:00";

    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    const pad = (num) => num.toString().padStart(2, '0');
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  };

  return {
    getDistanceFromLatLonInKm,
    deg2rad,
    formatDuration
  };
};
