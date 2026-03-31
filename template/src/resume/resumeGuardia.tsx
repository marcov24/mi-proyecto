export interface TraceData {
  unit: string;
  datetime: string;
  x: number;
  y: number;
  speed: number;
  fuelMotor: number;
  hoursMotor: number | null;
  caudalFlow: number;
  inputFlow: number;
  outputFlow: number;
  loadStatus: string;
}

interface GuardiaSummary {
  turno: "Día" | "Noche";
  distanciaKm: number;
  tiempoAparcadoMin: number;
  horasMotor: number;
  combustible: number;
  velocidadProm: number;
  velocidadMax: number;
}


interface ResumeGuardiaProps {
  data: TraceData[];
}

function getTurno(datetime: string): "Día" | "Noche" {
  const date = new Date(datetime);
  const hour = date.getUTCHours();
  // Turno Noche: 19:00 a 6:59 (del día siguiente), Turno Día: 7:00 a 18:59
  if (hour >= 7 && hour < 19) return "Día";
  return "Noche";
}

// Obtiene la fecha del día operativo (turno noche pertenece al día siguiente)
function getDiaOperativo(datetime: string): string {
  const date = new Date(datetime);
  const hour = date.getUTCHours();
  // Si es turno noche (19:00-06:59 UTC), pertenece al día ACTUAL si es antes de las 7, o al día siguiente si es después de las 19
  if (hour < 7) {
    // Entre 00:00 y 06:59, pertenece al día anterior (la noche empezó el día anterior a las 19)
    const prevDay = new Date(date);
    prevDay.setUTCDate(prevDay.getUTCDate() - 1);
    return prevDay.toISOString().slice(0, 10);
  } else if (hour >= 19) {
    // Entre 19:00 y 23:59, pertenece al día actual
    return date.toISOString().slice(0, 10);
  }
  // Turno día, pertenece al día actual
  return date.toISOString().slice(0, 10);
}

export const ResumeGuardia = ({ data }: ResumeGuardiaProps) => {
  const units = [...new Set(data.map((item) => item.unit))];

  // Agrupa los datos por día operativo y turno (tres turnos por día)
  function agruparPorDiaYTurno(datos: TraceData[]) {
    const agrupado: {
      [unidad: string]: {
        [fecha: string]: {
          [turno: string]: TraceData[];
        };
      };
    } = {};
    datos.forEach((item) => {
      const unidad = item.unit;
      const date = new Date(item.datetime);
      const hour = date.getUTCHours();
      // Determinar fecha base para el ciclo de 3 turnos
      let fechaBase: string;
      if (hour < 7) {
        // Entre 00:00 y 06:59, pertenece al día anterior
        const prevDay = new Date(date);
        prevDay.setUTCDate(prevDay.getUTCDate());
        fechaBase = prevDay.toISOString().slice(0, 10);
      } else if (hour >= 19) {
        // Entre 19:00 y 23:59, pertenece al día actual
        const nextDay = new Date(date);
        nextDay.setUTCDate(nextDay.getUTCDate()+1);
        fechaBase = nextDay.toISOString().slice(0, 10);
      } else {
        // Entre 07:00 y 18:59, pertenece al día actual
        const nextDay = new Date(date);
        nextDay.setUTCDate(nextDay.getUTCDate()+1);
        fechaBase = nextDay.toISOString().slice(0, 10);
      }
      // Determinar turno
      let turno: "Noche1" | "Día" | "Noche2";
      if (hour >= 19) {
        turno = "Noche2"; // noche que inicia ese día
      } else if (hour >= 7 && hour < 19) {
        turno = "Día";
      } else {
        turno = "Noche1"; // noche que termina ese día
      }
      if (!agrupado[unidad]) agrupado[unidad] = {};
      if (!agrupado[unidad][fechaBase]) agrupado[unidad][fechaBase] = { Noche1: [], Día: [], Noche2: [] };
      agrupado[unidad][fechaBase][turno].push(item);
    });
    return agrupado;
  }

  function calcularResumen(datos: TraceData[]): GuardiaSummary {
    // if (datos.length === 0) {
    //   return {
    //     turno: "Día",
    //     distanciaKm: 0,
    //     tiempoAparcadoMin: 0,
    //     horasMotor: 0,
    //     combustible: 0,
    //     velocidadProm: 0,
    //     velocidadMax: 0,
    //   };
    // }
    if (datos.length === 0) {
      return undefined;
    }
    // Distancia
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
    // Horas motor
    const validHours = datos.filter((d) => d.hoursMotor !== null && d.hoursMotor !== undefined)
      .sort((a, b) => new Date(a.datetime).getTime() - new Date(b.datetime).getTime());
    let horasMotor = 0;
    if (validHours.length > 0) {
      const start = validHours[0].hoursMotor ?? 0;
      const end = validHours[validHours.length - 1].hoursMotor ?? 0;
      horasMotor = end - start;
    }
    // Combustible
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
      distanciaKm,
      tiempoAparcadoMin,
      horasMotor,
      combustible,
      velocidadProm,
      velocidadMax,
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

  return (
    <div className="p-4 bg-gray-50">
      <h2 className="text-lg font-bold text-gray-800 mb-2">Resumen por Guardia (todas las unidades)</h2>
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
            {units.map((unit) => {
              const agrupado = agruparPorDiaYTurno(data.filter((item) => item.unit === unit));
              return Object.entries(agrupado[unit] || {}).sort(([a], [b]) => a.localeCompare(b)).map(([fecha, turnos]) => {
                return (["Noche1", "Día", "Noche2"] as const).map((turnoKey) => {
                  const datosTurno = turnos[turnoKey];
                  if (!datosTurno || datosTurno.length === 0) return null;
                  const resumen = calcularResumen(datosTurno);
                  let nombreTurno = "";
                  if (turnoKey === "Noche1") nombreTurno = "Noche";
                  if (turnoKey === "Día") nombreTurno = "Día";
                  if (turnoKey === "Noche2") nombreTurno = "Noche";
                  return (
                    <tr key={unit + '-' + fecha + '-' + turnoKey}>
                      <td className="px-2 py-2 whitespace-nowrap text-xs font-medium text-gray-900">{unit}</td>
                      <td className="px-2 py-2 whitespace-nowrap text-xs font-medium text-gray-900">{new Date(fecha).toLocaleDateString()}</td>
                      <td className="px-2 py-2 whitespace-nowrap text-xs font-medium text-gray-900">{nombreTurno}</td>
                      <td className="px-2 py-2 whitespace-nowrap text-xs text-gray-700">{resumen.distanciaKm.toFixed(2)}</td>
                      <td className="px-2 py-2 whitespace-nowrap text-xs text-gray-700">{resumen.tiempoAparcadoMin.toFixed(2)}</td>
                      <td className="px-2 py-2 whitespace-nowrap text-xs text-gray-700">{resumen.horasMotor.toFixed(2)}</td>
                      <td className="px-2 py-2 whitespace-nowrap text-xs text-gray-700">{resumen.combustible.toFixed(2)}</td>
                      <td className="px-2 py-2 whitespace-nowrap text-xs text-gray-700">{resumen.velocidadProm.toFixed(2)}</td>
                      <td className="px-2 py-2 whitespace-nowrap text-xs text-gray-700">{resumen.velocidadMax}</td>
                    </tr>
                  );
                });
              });
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
