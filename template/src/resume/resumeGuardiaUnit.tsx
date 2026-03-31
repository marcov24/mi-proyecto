import React, { useState } from "react";
import type { TraceData } from "./resumeGuardia";

interface GuardiaSummary {
  turno: "Día" | "Noche";
  fecha?: string;
  distanciaKm: number;
  tiempoAparcadoMin: number;
  horasMotor: number;
  combustible: number;
  velocidadProm: number;
  velocidadMax: number;
  unidad: string;
}

interface ResumeGuardiaUnitProps {
  data: TraceData[];
}

function getTurno(datetime: string): "Día" | "Noche" {
  const date = new Date(datetime);
  const hour = date.getUTCHours();
  if (hour >= 7 && hour < 19) return "Día";
  return "Noche";
}

// Obtiene la fecha del día operativo (turno noche pertenece al día siguiente)
function getDiaOperativo(datetime: string): string {
  const date = new Date(datetime);
  const hour = date.getUTCHours();
  if (hour < 7) {
    const prevDay = new Date(date);
    prevDay.setUTCDate(prevDay.getUTCDate() - 1);
    return prevDay.toISOString().slice(0, 10);
  } else if (hour >= 19) {
    return date.toISOString().slice(0, 10);
  }
  return date.toISOString().slice(0, 10);
}

export const ResumeGuardiaUnit: React.FC<ResumeGuardiaUnitProps> = ({ data }) => {
  const units = [...new Set(data.map((item) => item.unit))];
  const [selectedUnit, setSelectedUnit] = useState(units[0] || "");

  // Agrupa los datos por día operativo y turno (tres turnos por día)
  function agruparPorDiaYTurno(datos: TraceData[]) {
    const agrupado: {
      [fecha: string]: {
        [turno: string]: TraceData[];
      };
    } = {};
    datos.forEach((item) => {
      const date = new Date(item.datetime);
      const hour = date.getUTCHours();
      let fechaBase: string;
      if (hour < 7) {
        const prevDay = new Date(date);
        prevDay.setUTCDate(prevDay.getUTCDate());
        fechaBase = prevDay.toISOString().slice(0, 10);
      } else if (hour >= 19) {
        const nextDay = new Date(date);
        nextDay.setUTCDate(nextDay.getUTCDate()+1);
        fechaBase = nextDay.toISOString().slice(0, 10);
      } else {
        const nextDay = new Date(date);
        nextDay.setUTCDate(nextDay.getUTCDate()+1);
        fechaBase = nextDay.toISOString().slice(0, 10);
      }
      let turno: "Noche1" | "Día" | "Noche2";
      if (hour >= 19) {
        turno = "Noche2";
      } else if (hour >= 7 && hour < 19) {
        turno = "Día";
      } else {
        turno = "Noche1";
      }
      if (!agrupado[fechaBase]) agrupado[fechaBase] = { Noche1: [], Día: [], Noche2: [] };
      agrupado[fechaBase][turno].push(item);
    });
    return agrupado;
  }

  function calcularResumen(datos: TraceData[]): GuardiaSummary {
    if (datos.length === 0) {
      return undefined;
    }
    let distanciaKm = 0;
    for (let i = 1; i < datos.length; i++) {
      const prev = datos[i - 1];
      const curr = datos[i];
      distanciaKm += getDistanceFromLatLonInKm(prev.y, prev.x, curr.y, curr.x);
    }
    // Aparcamiento (conteo * intervalo promedio, en UTC)
    const parkingCount = datos.filter(d => d.speed === 0).length;
    let totalSeconds = 0;
    if (datos.length > 1) {
      const firstTime = new Date(datos[0].datetime).getTime();
      const lastTime = new Date(datos[datos.length - 1].datetime).getTime();
      totalSeconds = (lastTime - firstTime) / 1000;
    }
    const avgInterval = datos.length > 1 ? totalSeconds / (datos.length - 1) : 2;
    const parkingSeconds = parkingCount * avgInterval;
    const tiempoAparcadoMin = parkingSeconds / 60;
    const validHours = datos.filter((d) => d.hoursMotor !== null && d.hoursMotor !== undefined)
      .sort((a, b) => new Date(a.datetime).getTime() - new Date(b.datetime).getTime());
    let horasMotor = 0;
    if (validHours.length > 0) {
      const start = validHours[0].hoursMotor ?? 0;
      const end = validHours[validHours.length - 1].hoursMotor ?? 0;
      horasMotor = end - start;
    }
    let combustible = 0;
    if (datos.length > 0) {
      combustible = datos[datos.length - 1].fuelMotor - datos[0].fuelMotor;
    }
    // Velocidad promedio (distancia/tiempo, en UTC)
    let velocidadProm = 0;
    if (datos.length > 1) {
      const firstTime = new Date(datos[0].datetime).getTime();
      const lastTime = new Date(datos[datos.length - 1].datetime).getTime();
      const hours = (lastTime - firstTime) / (1000 * 3600);
      if (hours > 0) {
        velocidadProm = distanciaKm / hours;
      }
    }
    const velocidades = datos.map((d) => d.speed || 0);
    const velocidadMax = velocidades.length > 0 ? Math.max(...velocidades) : 0;
    return {
      turno: getTurno(datos[0].datetime),
      fecha: getDiaOperativo(datos[0].datetime),
      distanciaKm,
      tiempoAparcadoMin,
      horasMotor,
      combustible,
      velocidadProm,
      velocidadMax,
      unidad: selectedUnit,
    };
  }

  function getDistanceFromLatLonInKm(lat1: number, lon1: number, lat2: number, lon2: number) {
    const R = 6371;
    const dLat = deg2rad(lat2 - lat1);
    const dLon = deg2rad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }
  function deg2rad(deg: number) {
    return deg * (Math.PI / 180);
  }

  const filteredData = data.filter((item) => item.unit === selectedUnit);
  const agrupado = agruparPorDiaYTurno(filteredData);
  const resumenes: GuardiaSummary[] = [];
  Object.entries(agrupado).sort(([a], [b]) => a.localeCompare(b)).forEach(([fecha, turnos]) => {
    (["Noche1", "Día", "Noche2"] as const).forEach((turnoKey) => {
      const datosTurno = turnos[turnoKey];
      if (!datosTurno || datosTurno.length === 0) return;
      const resumen = calcularResumen(datosTurno);
      if (resumen) resumenes.push({ ...resumen, turno: turnoKey as any, fecha });
    });
  });

  return (
    <div className="p-4 bg-gray-50">
      <h2 className="text-lg font-bold text-gray-800 mb-2">Resumen por Guardia: {selectedUnit}</h2>
      <div className="mb-2 flex items-center gap-4">
        <label htmlFor="unit-select-guardia" className="text-sm font-semibold text-gray-700">
          Seleccionar Unidad:
        </label>
        <select
          id="unit-select-guardia"
          value={selectedUnit}
          onChange={(e) => setSelectedUnit(e.target.value)}
          className="px-3 py-2 text-sm text-black border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        >
          {units.map((unit) => (
            <option key={unit} value={unit}>
              {unit}
            </option>
          ))}
        </select>
      </div>
      <div className="bg-white rounded-lg shadow-md overflow-x-auto">
        <table className="w-full table-auto divide-y divide-gray-200 text-xs">
          <thead className="bg-linear-to-r from-blue-600 to-blue-700">
            <tr>
              <th className="px-2 py-2 text-left text-xs font-semibold text-white uppercase">Unidad</th>
              <th className="px-2 py-2 text-left text-xs font-semibold text-white uppercase">Fecha</th>
              <th className="px-2 py-2 text-left text-xs font-semibold text-white uppercase">Turno</th>
              <th className="px-2 py-2 text-left text-xs font-semibold text-white uppercase">Dist. (km)</th>
              <th className="px-2 py-2 text-left text-xs font-semibold text-white uppercase">Aparca. (min)</th>
              <th className="px-2 py-2 text-left text-xs font-semibold text-white uppercase">H. Motor</th>
              <th className="px-2 py-2 text-left text-xs font-semibold text-white uppercase">Comb. (L)</th>
              <th className="px-2 py-2 text-left text-xs font-semibold text-white uppercase">V. Prom.</th>
              <th className="px-2 py-2 text-left text-xs font-semibold text-white uppercase">V. Máx.</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {resumenes.map((r) => {
              let nombreTurno = "";
              if (r.turno === "Noche1") nombreTurno = "Noche";
              if (r.turno === "Día") nombreTurno = "Día";
              if (r.turno === "Noche2") nombreTurno = "Noche";
              return (
                <tr key={r.unidad + '-' + r.fecha + '-' + r.turno}>
                  <td className="px-2 py-2 whitespace-nowrap text-xs font-medium text-gray-900">{r.unidad}</td>
                  <td className="px-2 py-2 whitespace-nowrap text-xs font-medium text-gray-900">{r.fecha ? new Date(r.fecha).toLocaleDateString() : ''}</td>
                  <td className="px-2 py-2 whitespace-nowrap text-xs font-medium text-gray-900">{nombreTurno}</td>
                  <td className="px-2 py-2 whitespace-nowrap text-xs text-gray-700">{r.distanciaKm.toFixed(2)}</td>
                  <td className="px-2 py-2 whitespace-nowrap text-xs text-gray-700">{r.tiempoAparcadoMin.toFixed(2)}</td>
                  <td className="px-2 py-2 whitespace-nowrap text-xs text-gray-700">{r.horasMotor.toFixed(2)}</td>
                  <td className="px-2 py-2 whitespace-nowrap text-xs text-gray-700">{r.combustible.toFixed(2)}</td>
                  <td className="px-2 py-2 whitespace-nowrap text-xs text-gray-700">{r.velocidadProm.toFixed(2)}</td>
                  <td className="px-2 py-2 whitespace-nowrap text-xs text-gray-700">{r.velocidadMax}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
