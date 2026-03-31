import type { TraceData } from "../resume/resumeGuardia";

interface SpeedTableProps {
  data: TraceData[];
}

export const SpeedTable = ({ data }: SpeedTableProps) => {
  return (
    <div className="p-4 bg-gray-50">
      <h2 className="text-lg font-bold text-gray-800 mb-2">Cuadro de Velocidad</h2>
      <div className="bg-white rounded-lg shadow-md overflow-x-auto">
        <table className="w-full table-auto divide-y divide-gray-200 text-xs">
          <thead className="bg-linear-to-r from-cyan-600 to-blue-700">
            <tr>
              <th className="px-2 py-2 text-left text-xs font-semibold text-white uppercase">Unidad</th>
              <th className="px-2 py-2 text-left text-xs font-semibold text-white uppercase">Velocidad</th>
              <th className="px-2 py-2 text-left text-xs font-semibold text-white uppercase">Latitud</th>
              <th className="px-2 py-2 text-left text-xs font-semibold text-white uppercase">Longitud</th>
              <th className="px-2 py-2 text-left text-xs font-semibold text-white uppercase">Fecha/Hora</th>
              <th className="px-2 py-2 text-left text-xs font-semibold text-white uppercase">Caudal (G/H)</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {data.map((row, idx) => (
              <tr key={idx}>
                <td className="px-2 py-2 whitespace-nowrap text-xs text-gray-900">{row.unit}</td>
                <td className="px-2 py-2 whitespace-nowrap text-xs text-blue-700 font-semibold">{row.speed}</td>
                <td className="px-2 py-2 whitespace-nowrap text-xs text-gray-700">{row.y}</td>
                <td className="px-2 py-2 whitespace-nowrap text-xs text-gray-700">{row.x}</td>
                <td className="px-2 py-2 whitespace-nowrap text-xs text-gray-700">{row.datetime ? new Date(row.datetime).toLocaleString() : ''}</td>
                <td className="px-2 py-2 whitespace-nowrap text-xs text-green-700 font-semibold">{row.caudalFlow}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
