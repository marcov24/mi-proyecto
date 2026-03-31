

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

  return (
    <div className="p-4 bg-gray-50">
      <div className="w-full">
        <h2 className="text-xl font-bold text-gray-800 mb-4">Resumen por Grupo</h2>
        
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <table className="w-full table-auto divide-y divide-gray-200 text-xs">
            <thead className="bg-gradient-to-r from-blue-600 to-blue-700">
              <tr>
                <th className="px-2 py-2 text-left text-xs font-semibold text-white uppercase">
                  Unidad
                </th>
                <th className="px-2 py-2 text-left text-xs font-semibold text-white uppercase">
                  Dist. (km)
                </th>
                <th className="px-2 py-2 text-left text-xs font-semibold text-white uppercase">
                  Dist. (m)
                </th>
                <th className="px-2 py-2 text-left text-xs font-semibold text-white uppercase">
                  Aparca. (min)
                </th>
                <th className="px-2 py-2 text-left text-xs font-semibold text-white uppercase">
                  Aparca.
                </th>
                <th className="px-2 py-2 text-left text-xs font-semibold text-white uppercase">
                  H. Motor (min)
                </th>
                <th className="px-2 py-2 text-left text-xs font-semibold text-white uppercase">
                  H. Motor
                </th>
                <th className="px-2 py-2 text-left text-xs font-semibold text-white uppercase">
                  Comb. (L)
                </th>
                <th className="px-2 py-2 text-left text-xs font-semibold text-white uppercase">
                  V. Prom.
                </th>
                <th className="px-2 py-2 text-left text-xs font-semibold text-white uppercase">
                  V. Máx.
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
                {Units.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-2 py-6 text-center text-gray-500 text-xs">
                      No hay datos para mostrar
                    </td>
                  </tr>
                ) : (
                  Units.map((item, index) => {
                    const unitData = data.filter((e) => e.unit === item);
                    const sortedData = [...unitData].sort((a, b) => new Date(a.datetime).getTime() - new Date(b.datetime).getTime());
                    
                    // Calcular distancia en km
                    let totalDistanceKm = 0;
                    for (let i=1; i<sortedData.length; i++) {
                      const prev = sortedData[i-1];
                      const curr = sortedData[i];
                      const dist = getDistanceFromLatLonInKm(prev.y, prev.x, curr.y, curr.x);
                      totalDistanceKm += dist;
                    }
                    
                    // Calcular tiempo de aparcamiento
                    // Nueva lógica: estimación por conteo y promedio de intervalo
                    const parkingCount = sortedData.filter(d => d.speed === 0).length;
                    let totalSeconds = 0;
                    if (sortedData.length > 1) {
                      const firstTime = new Date(sortedData[0].datetime);
                      const lastTime = new Date(sortedData[sortedData.length - 1].datetime);
                      totalSeconds = (lastTime - firstTime) / 1000;
                    }
                    const avgInterval = sortedData.length > 1 ? totalSeconds / (sortedData.length - 1) : 2;
                    const parkingSeconds = parkingCount * avgInterval;
                    const parkingMinutes = parkingSeconds / 60;
                    
                    // Calcular horas de motor
                    const validHours = unitData
                      .filter((d) => d.hoursMotor !== null && d.hoursMotor !== undefined)
                      .sort((a, b) => new Date(a.datetime).getTime() - new Date(b.datetime).getTime());
                    let engineHours = 0;
                    if (validHours.length > 0) {
                      const startHours = validHours[0].hoursMotor;
                      const endHours = validHours[validHours.length - 1].hoursMotor;
                      engineHours = endHours - startHours;
                    }
                    const engineMinutes = engineHours * 60;
                    const engineHoursInMs = engineHours * 60 * 60 * 1000;
                    
                    // Calcular combustible
                    let fuelUsed = 0;
                    if (sortedData.length > 0) {
                      const startFuel = sortedData[0].fuelMotor;
                      const endFuel = sortedData[sortedData.length - 1].fuelMotor;
                      fuelUsed = endFuel - startFuel;
                      console.log('combustible', fuelUsed)
                    }
                    
                    // Calcular velocidades
                    let avgSpeed = 0;
                    if (sortedData.length > 1) {
                      const firstTime = new Date(sortedData[0].datetime);
                      const lastTime = new Date(sortedData[sortedData.length - 1].datetime);
                      const hours = (lastTime - firstTime) / (1000 * 3600);
                      if (hours > 0) {
                        avgSpeed = totalDistanceKm / hours;
                      }
                    }
                    const speeds = unitData.map((e) => e.speed || 0);
                    const maxSpeed = speeds.length > 0 ? Math.max(...speeds) : 0;
                    
                    return (
                      <tr key={item} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                        <td className="px-2 py-3 whitespace-nowrap text-xs font-medium text-gray-900">
                          <span className="inline-flex items-center px-2 py-1 rounded-md bg-blue-100 text-blue-700 font-semibold">
                            {item}
                          </span>
                        </td>
                        <td className="px-2 py-3 whitespace-nowrap text-xs text-gray-700">
                          <span className="font-semibold text-blue-600">{totalDistanceKm.toFixed(2)}</span>
                        </td>
                        <td className="px-2 py-3 whitespace-nowrap text-xs text-gray-700">
                          <span className="font-semibold text-green-600">{(totalDistanceKm * 1000).toFixed(0)}</span>
                        </td>
                        <td className="px-2 py-3 whitespace-nowrap text-xs text-gray-700">
                          <span className="font-semibold text-orange-600">{parkingMinutes.toFixed(2)}</span>
                        </td>
                        <td className="px-2 py-3 whitespace-nowrap text-xs text-gray-700">
                          <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-orange-100 text-orange-800">
                            {formatDuration(parkingSeconds * 1000)}
                          </span>
                        </td>
                        <td className="px-2 py-3 whitespace-nowrap text-xs text-gray-700">
                          <span className="font-semibold text-purple-600">{engineMinutes.toFixed(2)}</span>
                        </td>
                        <td className="px-2 py-3 whitespace-nowrap text-xs text-gray-700">
                          <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-purple-100 text-purple-800">
                            {formatDuration(engineHoursInMs)}
                          </span>
                        </td>
                        <td className="px-2 py-3 whitespace-nowrap text-xs text-gray-700">
                          <span className="font-semibold text-red-600">{fuelUsed.toFixed(2)}</span>
                        </td>
                        <td className="px-2 py-3 whitespace-nowrap text-xs text-gray-700">
                          <span className="font-semibold text-indigo-600">{avgSpeed.toFixed(2)}</span>
                        </td>
                        <td className="px-2 py-3 whitespace-nowrap text-xs text-gray-700">
                          <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-red-100 text-red-800">
                            {maxSpeed}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
        </div>
      </div>
    </div>
  );
};
