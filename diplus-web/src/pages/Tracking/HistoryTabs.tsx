import { useState } from 'react';
import AnalisisRutaHistorial from "./Historial";
import CyclesTracking from "./Cycles";
import HistorialGeofence from "./HistorialGeofence";

const HistoryTabs = () => {
  const [activeTab, setActiveTab] = useState<'historical' | 'cycles' | 'geofence'>('historical');

  return (
    <div className="relative h-full w-full bg-[#1e1e1e] text-white">
      {/* Floating Menu - Dark Theme */}
      <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-[50] w-auto">
        <nav className="bg-gray-800/90 backdrop-blur-sm shadow-lg rounded-full px-2 py-1.5 flex gap-1 border border-gray-700">
          <button
            onClick={() => setActiveTab('historical')}
            className={`
              whitespace-nowrap px-6 py-1.5 rounded-full text-xs font-semibold transition-all duration-200
              ${activeTab === 'historical'
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-gray-400 hover:text-white hover:bg-gray-700'}
            `}
          >
            Histórico
          </button>
          <button
            onClick={() => setActiveTab('cycles')}
            className={`
              whitespace-nowrap px-6 py-1.5 rounded-full text-xs font-semibold transition-all duration-200
              ${activeTab === 'cycles'
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-gray-400 hover:text-white hover:bg-gray-700'}
            `}
          >
            Por Ciclos
          </button>
          <button
            onClick={() => setActiveTab('geofence')}
            className={`
              whitespace-nowrap px-6 py-1.5 rounded-full text-xs font-semibold transition-all duration-200
              ${activeTab === 'geofence'
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-gray-400 hover:text-white hover:bg-gray-700'}
            `}
          >
            Por Geocerca
          </button>
        </nav>
      </div>

      {/* Content - Keep Alive for Maps */}
      <div className="relative h-full w-full overflow-hidden">
        <div
          className={`absolute inset-0 w-full h-full transition-opacity duration-300 ease-in-out ${activeTab === 'historical' ? 'z-10 opacity-100 pointer-events-auto' : 'z-0 opacity-0 pointer-events-none'
            }`}
        >
          <AnalisisRutaHistorial />
        </div>

        <div
          className={`absolute inset-0 w-full h-full transition-opacity duration-300 ease-in-out ${activeTab === 'cycles' ? 'z-10 opacity-100 pointer-events-auto' : 'z-0 opacity-0 pointer-events-none'
            }`}
        >
          <CyclesTracking />
        </div>

        <div
          className={`absolute inset-0 w-full h-full transition-opacity duration-300 ease-in-out ${activeTab === 'geofence' ? 'z-10 opacity-100 pointer-events-auto' : 'z-0 opacity-0 pointer-events-none'
            }`}
        >
          <HistorialGeofence />
        </div>
      </div>
    </div>
  );
};

export default HistoryTabs;
