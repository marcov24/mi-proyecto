type StatsSummaryProps = {
  className?: string;
  unitLabel?: string;
  stats: {
    count: number;
    maxRange: string;
    stdDev: number;
    min: number;
    avg: number;
    max: number;
  };
};

export const StatsSummary = ({ stats, className, unitLabel = "gal/h" }: StatsSummaryProps) => {
  return (
    <div className={`grid  gap-1 text-center ${className}`}>
      <div className="bg-black/50 py-2 px-3 rounded-lg">
        <p className="text-[9px] text-blue-400 font-medium">
          Total de Registros
        </p>
        <p className="text-[14px] font-bold text-blue-400">{stats.count}</p>
      </div>
      <div className="bg-black/50 py-2 px-5 rounded-lg">
        <p className="text-[9px] text-green-400 font-medium">
          Rango Más Frecuente
        </p>
        <p className="text-[14px] font-bold text-green-400">
          [{stats.maxRange}]
        </p>
      </div>
      <div className="bg-black/50 py-2 px-3 rounded-lg">
        <p className="text-[9px] text-red-400 font-medium">
          Desviación Estándar
        </p>
        <p className="text-[14px] font-bold text-red-400">
          {stats.stdDev > 0 ? `${stats.stdDev} ` : "N/A"}
          <span className="text-[8px]">{unitLabel}</span>
        </p>
      </div>
      <div className="bg-black/50 py-2 px-3 rounded-lg">
        <p className="text-[9px] text-orange-400 font-medium">Valor Mínimo</p>
        <p className="text-[14px] font-bold text-orange-400">
          {stats.min} <small>{unitLabel}</small>
        </p>
      </div>
      <div className="bg-black/50 py-2 px-3 rounded-lg">
        <p className="text-[9px] text-purple-400 font-medium">Promedio</p>
        <p className="text-[14px] font-bold text-purple-400">
          {stats.avg > 0 ? `${stats.avg} ` : "N/A"}
          <span className="text-[8px]">{unitLabel}</span>
        </p>
      </div>
      <div className="bg-black/50 py-2 px-3 rounded-lg">
        <p className="text-[9px] text-indigo-400 font-medium">Valor Máximo</p>
        <p className="text-[14px] font-bold text-indigo-400">
          {stats.max > 0 ? `${stats.max} ` : "N/A"}
          <span className="text-[8px]">{unitLabel}</span>
        </p>
      </div>
    </div>
  );
};
