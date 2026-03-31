import { useState } from 'react';
import { ResumeGroup } from './resume/resumeGroup';
import { ResumeDetail } from './resume/resumeDetail';
import { ResumeTotal } from './resume/resumeTotal';
import { ResumeGuardia } from './resume/resumeGuardia';
import { ResumeGuardiaUnit } from './resume/resumeGuardiaUnit';
import { ResumeGuardiaTotal } from './resume/resumeGuardiaTotal';
// import { SpeedTable } from './resume/SpeedTable';
import fakeData from './data/tracing_V2.json';
import type { TraceData } from './resume/resumeGuardia';

console.log("fakeData", fakeData);




function App() {
  const typedData: TraceData[] = fakeData as TraceData[];
  const units = [...new Set(typedData.map((item) => item.unit))];
  const [selectedUnit, setSelectedUnit] = useState(units[0] || "");
  
  // Filtros aplicados (los que se usan en el filtrado)
  const [groupStart, setGroupStart] = useState("");
  const [groupEnd, setGroupEnd] = useState("");
  const [totalStart, setTotalStart] = useState("");
  const [totalEnd, setTotalEnd] = useState("");
  const [detailStart, setDetailStart] = useState("");
  const [detailEnd, setDetailEnd] = useState("");
  const [guardiaStart, setGuardiaStart] = useState("");
  const [guardiaEnd, setGuardiaEnd] = useState("");
  const [guardiaUnitStart, setGuardiaUnitStart] = useState("");
  const [guardiaUnitEnd, setGuardiaUnitEnd] = useState("");
  const [speedStart, setSpeedStart] = useState("");
  const [speedEnd, setSpeedEnd] = useState("");
  
  // Filtros temporales (inputs del usuario antes de aplicar)
  const [tempGroupStart, setTempGroupStart] = useState("");
  const [tempGroupEnd, setTempGroupEnd] = useState("");
  const [tempTotalStart, setTempTotalStart] = useState("");
  const [tempTotalEnd, setTempTotalEnd] = useState("");
  const [tempDetailStart, setTempDetailStart] = useState("");
  const [tempDetailEnd, setTempDetailEnd] = useState("");
  const [tempGuardiaStart, setTempGuardiaStart] = useState("");
  const [tempGuardiaEnd, setTempGuardiaEnd] = useState("");
  const [tempGuardiaUnitStart, setTempGuardiaUnitStart] = useState("");
  const [tempGuardiaUnitEnd, setTempGuardiaUnitEnd] = useState("");
  const [tempSpeedStart, setTempSpeedStart] = useState("");
  const [tempSpeedEnd, setTempSpeedEnd] = useState("");

  // Obtiene la fecha del día operativo (turno noche pertenece al día siguiente)
  const getDiaOperativo = (datetime: string): string => {
    const date = new Date(datetime);
    const hour = date.getHours();
    // Si es turno noche (19:00-06:59), pertenece al día siguiente
    if (hour >= 19 || hour < 7) {
      const nextDay = new Date(date);
      nextDay.setDate(nextDay.getDate() + 1);
      return nextDay.toISOString().slice(0, 10);
    }
    return date.toISOString().slice(0, 10);
  };

  const filterByDate = (data: TraceData[], start: string, end: string) => {
    // Convertir los valores de los inputs a milisegundos UTC
    const startMs = start ? Date.parse(start + 'Z') : null;
    const endMs = end ? Date.parse(end + 'Z') : null;
    const filtered = data.filter((item) => {
      const itemMs = Date.parse(item.datetime);
      const afterStart = !startMs || itemMs >= startMs;
      const beforeEnd = !endMs || itemMs <= endMs;
      return afterStart && beforeEnd;
    });
    console.log('Filtro aplicado:', { start, end, registros: filtered.length });
    return filtered;
  };

  // Filtro de unidad para SpeedTable
  const [speedUnit, setSpeedUnit] = useState(units[0] || "");

  return (
    <div>
      <div className="flex flex-col gap-6 p-4">
        {/* Filtro de fecha y unidad para Cuadro de Velocidad */}
        {/* <div>
          <div className="bg-white rounded-lg shadow-md p-4 flex flex-wrap gap-4 items-center">
            <label className="text-sm font-semibold text-gray-700">Filtrar por fecha (Velocidad):</label>
            <input type="datetime-local" value={tempSpeedStart} onChange={e => setTempSpeedStart(e.target.value)} className="px-2 py-1 text-black border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-cyan-500" />
            <span className="text-gray-500">a</span>
            <input type="datetime-local" value={tempSpeedEnd} onChange={e => setTempSpeedEnd(e.target.value)} className="px-2 py-1 text-black border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-cyan-500" />
            <button onClick={() => { setSpeedStart(tempSpeedStart); setSpeedEnd(tempSpeedEnd); }} className="px-4 py-2 bg-black text-white rounded hover:bg-gray-800 font-semibold text-sm">Aplicar</button>
            <label className="ml-4 text-sm font-semibold text-gray-700">Unidad:</label>
            <select
              value={speedUnit}
              onChange={e => setSpeedUnit(e.target.value)}
              className="px-3 py-2 text-sm text-black border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
            >
              {units.map((unit) => (
                <option key={unit} value={unit}>{unit}</option>
              ))}
            </select>
          </div>
          <SpeedTable data={filterByDate(typedData.filter(row => row.unit === speedUnit), speedStart, speedEnd)} />
        </div> */}
        {/* Filtro de fecha para Resumen por Grupo */}
        <div className="bg-white rounded-lg shadow-md p-4 flex flex-wrap gap-4 items-center">
          <label className="text-sm font-semibold text-gray-700">Filtrar por fecha (Grupo):</label>
          <input type="datetime-local" value={tempGroupStart} onChange={e => setTempGroupStart(e.target.value)} className="px-2 py-1 text-black border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-green-500" />
          <span className="text-gray-500">a</span>
          <input type="datetime-local" value={tempGroupEnd} onChange={e => setTempGroupEnd(e.target.value)} className="px-2 py-1 text-black border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-green-500" />
          <button onClick={() => { setGroupStart(tempGroupStart); setGroupEnd(tempGroupEnd); }} className="px-4 py-2 bg-black text-white rounded hover:bg-gray-800 font-semibold text-sm">Aplicar</button>
        </div>
        <ResumeGroup data={filterByDate(typedData, groupStart, groupEnd)} />

        {/* Filtro de fecha para Resumen Total */}
        {/* <div className="bg-white rounded-lg shadow-md p-4 flex flex-wrap gap-4 items-center">
          <label className="text-sm font-semibold text-gray-700">Filtrar por fecha (Total):</label>
          <input type="datetime-local" value={tempTotalStart} onChange={e => setTempTotalStart(e.target.value)} className="px-2 py-1 text-black border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-purple-500" />
          <span className="text-gray-500">a</span>
          <input type="datetime-local" value={tempTotalEnd} onChange={e => setTempTotalEnd(e.target.value)} className="px-2 py-1 text-black border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-purple-500" />
          <button onClick={() => { setTotalStart(tempTotalStart); setTotalEnd(tempTotalEnd); }} className="px-4 py-2 bg-black text-white rounded hover:bg-gray-800 font-semibold text-sm">Aplicar</button>
        </div>

        <ResumeTotal data={filterByDate(typedData, totalStart, totalEnd)} /> */}

        {/* Filtro de fecha para Resumen Total por Guardia */}
        <div className="bg-white rounded-lg shadow-md p-4 flex flex-wrap gap-4 items-center">
          <label className="text-sm font-semibold text-gray-700">Filtrar por fecha (Guardia Total):</label>
          <input type="datetime-local" value={tempGuardiaStart} onChange={e => setTempGuardiaStart(e.target.value)} className="px-2 py-1 text-black border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500" />
          <span className="text-gray-500">a</span>
          <input type="datetime-local" value={tempGuardiaEnd} onChange={e => setTempGuardiaEnd(e.target.value)} className="px-2 py-1 text-black border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500" />
          <button onClick={() => { setGuardiaStart(tempGuardiaStart); setGuardiaEnd(tempGuardiaEnd); }} className="px-4 py-2 bg-black text-white rounded hover:bg-gray-800 font-semibold text-sm">Aplicar</button>
        </div>
        <div className="bg-white rounded-lg shadow-md p-4">
          <ResumeGuardiaTotal data={filterByDate(typedData, guardiaStart, guardiaEnd)} />
        </div>

        {/* Filtro de fecha para Resumen Detalle */}
        {/* <div className="bg-white rounded-lg shadow-md p-4">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="flex items-center gap-2">
              <label className="text-sm font-semibold text-gray-700">Filtrar por fecha (Detalle):</label>
              <input type="datetime-local" value={tempDetailStart} onChange={e => setTempDetailStart(e.target.value)} className="px-2 py-1 text-black border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <span className="text-gray-500">a</span>
              <input type="datetime-local" value={tempDetailEnd} onChange={e => setTempDetailEnd(e.target.value)} className="px-2 py-1 text-black border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <button onClick={() => { setDetailStart(tempDetailStart); setDetailEnd(tempDetailEnd); }} className="px-3 py-1 bg-black text-white rounded hover:bg-gray-800 font-semibold text-sm">Aplicar</button>
            </div>
            <div className="flex items-center gap-4">
              <label htmlFor="unit-select" className="text-sm font-semibold text-gray-700">
                Seleccionar Unidad:
              </label>
              <select
                id="unit-select"
                value={selectedUnit}
                onChange={(e) => setSelectedUnit(e.target.value)}
                className="px-3 py-2 text-sm text-black border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
              >
                {units.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
        <ResumeDetail data={filterByDate(typedData, detailStart, detailEnd)} unitName={selectedUnit} /> */}

        {/* Filtro de fecha para Resumen por Guardia (todas las unidades) */}
        <div className="bg-white rounded-lg shadow-md p-4 flex flex-wrap gap-4 items-center">
          <label className="text-sm font-semibold text-gray-700">Filtrar por fecha y hora (Guardia):</label>
          <input type="datetime-local" value={tempGuardiaStart} onChange={e => setTempGuardiaStart(e.target.value)} className="px-2 py-1 text-black border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500" />
          <span className="text-gray-500">a</span>
          <input type="datetime-local" value={tempGuardiaEnd} onChange={e => setTempGuardiaEnd(e.target.value)} className="px-2 py-1 text-black border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500" />
          <button onClick={() => { setGuardiaStart(tempGuardiaStart); setGuardiaEnd(tempGuardiaEnd); }} className="px-4 py-2 bg-black text-white rounded hover:bg-gray-800 font-semibold text-sm">Aplicar</button>
        </div>
        <ResumeGuardia data={filterByDate(typedData, guardiaStart, guardiaEnd)} />

        {/* Filtro de fecha para Resumen por Guardia (unidad seleccionable) */}
        <div className="bg-white rounded-lg shadow-md p-4 flex flex-wrap gap-4 items-center">
          <label className="text-sm font-semibold text-gray-700">Filtrar por fecha (Guardia Unidad):</label>
          <input type="datetime-local" value={tempGuardiaUnitStart} onChange={e => setTempGuardiaUnitStart(e.target.value)} className="px-2 py-1 border text-black border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500" />
          <span className="text-gray-500">a</span>
          <input type="datetime-local" value={tempGuardiaUnitEnd} onChange={e => setTempGuardiaUnitEnd(e.target.value)} className="px-2 py-1 border text-black border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500" />
          <button onClick={() => { setGuardiaUnitStart(tempGuardiaUnitStart); setGuardiaUnitEnd(tempGuardiaUnitEnd); }} className="px-4 py-2 bg-black text-white rounded hover:bg-gray-800 font-semibold text-sm">Aplicar</button>
        </div>
        <ResumeGuardiaUnit data={filterByDate(typedData, guardiaUnitStart, guardiaUnitEnd)} />
      </div>
    </div>
  )
}

export default App;
