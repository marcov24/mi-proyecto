
interface ResumeTotalProps {
  data: any[];
}

export const ResumeTotal = ({ data }: ResumeTotalProps) => {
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
    
    if (hours >= 24) {
      const days = Math.floor(hours / 24);
      const remainingHours = hours % 24;
      return `${days} día${days > 1 ? 's' : ''} ${pad(remainingHours)}:${pad(minutes)}:${pad(seconds)}`;
    }
    
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  };

  const Units = [...new Set(data.map((item) => item.unit))];

  // Calcular totales para todas las unidades
  let totalDistanceKm = 0;
  let totalParkingTime = 0;
  let totalEngineHours = 0;
  let totalFuelUsed = 0;
  let totalAvgSpeed = 0;
  let globalMaxSpeed = 0;

  Units.forEach((unit) => {
    const unitData = data.filter((e) => e.unit === unit);
    const sortedData = [...unitData].sort((a, b) => new Date(a.datetime).getTime() - new Date(b.datetime).getTime());

    // Calcular distancia
    let unitDistanceKm = 0;
    for (let i = 1; i < sortedData.length; i++) {
      const prev = sortedData[i - 1];
      const curr = sortedData[i];
      const dist = getDistanceFromLatLonInKm(prev.y, prev.x, curr.y, curr.x);
      unitDistanceKm += dist;
    }
    totalDistanceKm += unitDistanceKm;

    // Calcular tiempo de aparcamiento (lógica de conteo y promedio de intervalo)
    const parkingCount = sortedData.filter(d => d.speed === 0).length;
    let totalSeconds = 0;
    if (sortedData.length > 1) {
      const firstTime = new Date(sortedData[0].datetime);
      const lastTime = new Date(sortedData[sortedData.length - 1].datetime);
      totalSeconds = (lastTime - firstTime) / 1000;
    }
    const avgInterval = sortedData.length > 1 ? totalSeconds / (sortedData.length - 1) : 2;
    const parkingSeconds = parkingCount * avgInterval;
    totalParkingTime += parkingSeconds * 1000;

    // Calcular horas de motor
    const validHours = unitData
      .filter((d) => d.hoursMotor !== null && d.hoursMotor !== undefined)
      .sort((a, b) => new Date(a.datetime).getTime() - new Date(b.datetime).getTime());
    if (validHours.length > 0) {
      const startHours = validHours[0].hoursMotor;
      const endHours = validHours[validHours.length - 1].hoursMotor;
      totalEngineHours += (endHours - startHours);
    }

    // Calcular combustible
    if (sortedData.length > 0) {
      const startFuel = sortedData[0].fuelMotor;
      const endFuel = sortedData[sortedData.length - 1].fuelMotor;
      totalFuelUsed += (endFuel - startFuel);
    }

    // Calcular velocidad promedio (distancia/tiempo)
    let unitAvgSpeed = 0;
    if (sortedData.length > 1) {
      const firstTime = new Date(sortedData[0].datetime);
      const lastTime = new Date(sortedData[sortedData.length - 1].datetime);
      const hours = (lastTime - firstTime) / (1000 * 3600);
      if (hours > 0) {
        unitAvgSpeed = unitDistanceKm / hours;
      }
    }
    totalAvgSpeed += unitAvgSpeed;

    // Calcular velocidad máxima
    const speeds = unitData.map((e) => e.speed || 0);
    const unitMaxSpeed = speeds.length > 0 ? Math.max(...speeds) : 0;
    globalMaxSpeed = Math.max(globalMaxSpeed, unitMaxSpeed);
  });

  const avgSpeedOverall = Units.length > 0 ? totalAvgSpeed / Units.length : 0;
  const parkingMinutes = totalParkingTime / (1000 * 60);
  const engineMinutes = totalEngineHours * 60;
  const engineHoursInMs = totalEngineHours * 60 * 60 * 1000;

  return (
    <div className="p-4 bg-gray-50">
      <div className="w-full">
        <h2 className="text-xl font-bold text-gray-800 mb-4">
          Resumen Total de Todas las Unidades
        </h2>
        
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <table className="w-full table-auto divide-y divide-gray-200 text-xs">
            <thead className="bg-gradient-to-r from-purple-600 to-purple-700">
              <tr>
                <th className="px-2 py-2 text-left text-xs font-semibold text-white uppercase">
                  Total Unidades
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
              {data.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-2 py-6 text-center text-gray-500 text-xs">
                    No hay datos para mostrar
                  </td>
                </tr>
              ) : (
                <tr className="bg-purple-50">
                  <td className="px-2 py-2 whitespace-nowrap text-xs font-medium text-gray-900">
                    <span className="inline-flex items-center px-2 py-1 rounded-md bg-purple-100 text-purple-700 font-semibold">
                      {Units.length} Unidades
                    </span>
                  </td>
                  <td className="px-2 py-2 whitespace-nowrap text-xs text-gray-700">
                    <span className="font-bold text-blue-600">{totalDistanceKm.toFixed(2)}</span>
                  </td>
                  <td className="px-2 py-2 whitespace-nowrap text-xs text-gray-700">
                    <span className="font-bold text-green-600">{(totalDistanceKm * 1000).toFixed(0)}</span>
                  </td>
                  <td className="px-2 py-2 whitespace-nowrap text-xs text-gray-700">
                    <span className="font-bold text-orange-600">{parkingMinutes.toFixed(2)}</span>
                  </td>
                  <td className="px-2 py-2 whitespace-nowrap text-xs text-gray-700">
                    <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-bold bg-orange-100 text-orange-800">
                      {formatDuration(totalParkingTime)}
                    </span>
                  </td>
                  <td className="px-2 py-2 whitespace-nowrap text-xs text-gray-700">
                    <span className="font-bold text-purple-600">{engineMinutes.toFixed(2)}</span>
                  </td>
                  <td className="px-2 py-2 whitespace-nowrap text-xs text-gray-700">
                    <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-bold bg-purple-100 text-purple-800">
                      {formatDuration(engineHoursInMs)}
                    </span>
                  </td>
                  <td className="px-2 py-2 whitespace-nowrap text-xs text-gray-700">
                    <span className="font-bold text-red-600">{totalFuelUsed.toFixed(2)}</span>
                  </td>
                  <td className="px-2 py-2 whitespace-nowrap text-xs text-gray-700">
                    <span className="font-bold text-indigo-600">{avgSpeedOverall.toFixed(2)}</span>
                  </td>
                  <td className="px-2 py-2 whitespace-nowrap text-xs text-gray-700">
                    <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-bold bg-red-100 text-red-800">
                      {globalMaxSpeed}
                    </span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        {data.length > 0 && (
          <div className="mt-4 text-xs text-gray-600">
            Total de registros analizados: <span className="font-semibold">{data.length}</span> • 
            Unidades: <span className="font-semibold">{Units.join(', ')}</span>
          </div>
        )}
      </div>
    </div>
  );
};
