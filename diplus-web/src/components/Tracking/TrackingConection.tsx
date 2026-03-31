export default function TrackingConnection({
  connectionStats,
}: {
  connectionStats: any;
}) {
  return (
    <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center z-20">
    <div className="bg-white rounded-2xl py-6 px-8 text-center max-w-xs space-y-1.5">
      <div className="">
        <svg
          className="w-12 h-12 text-gray-400 mx-auto"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
          />
        </svg>
      </div>
      <h3 className="text-md font-semibold text-zinc-900">
        Esperando datos de ubicación
      </h3>
      <p className="text-zinc-400 text-xs">
        Los camiones aparecerán en el mapa cuando estén transmitiendo su
        ubicación válida
      </p>
      {connectionStats.totalTrucks > 0 && (
        <p className="text-sm text-yellow-600">
          Se detectaron {connectionStats.totalTrucks} camiones, pero sin
          coordenadas válidas
        </p>
      )}
    </div>
  </div>
  );
}