import { useGlobalData } from "@/hooks/useGlobalData";
import { Input } from "@/components/ui/input";

const TruckConfiguration = () => {
  const { fuelThresholds, setFuelThresholds } = useGlobalData();

  return (
    <>
      <div className="flex flex-col gap-4 mb-4 items-center text-center">
        <div>
          <div className="flex items-center justify-center gap-2">
            <h1 className="text-xl font-bold leading-6">
              Información de combustible
            </h1>
          </div>
          <p className="text-zinc-400 text-xs">
            Administre la información de combustible aquí.
          </p>
        </div>

        <div className="flex gap-4 items-end justify-center">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-zinc-500">Combustible Bajo (Rojo)</label>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                className="w-20 h-8"
                value={fuelThresholds.low}
                onChange={(e) => setFuelThresholds(prev => ({ ...prev, low: Number(e.target.value) }))}
              />
              <span className="text-sm font-bold text-zinc-600">%</span>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-zinc-500">Combustible Medio (Amarillo)</label>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                className="w-20 h-8"
                value={fuelThresholds.high}
                onChange={(e) => setFuelThresholds(prev => ({ ...prev, high: Number(e.target.value) }))}
              />
              <span className="text-sm font-bold text-zinc-600">%</span>
            </div>
          </div>
        </div>
      </div>
    </>
  )
};

export default TruckConfiguration;