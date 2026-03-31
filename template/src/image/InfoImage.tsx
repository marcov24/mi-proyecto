// ruta: src/components/Configuration/InfoImage/InfoImage.tsx
import { Button } from "@/components/ui/button";
import { ImageDataTable } from "../Table/ImageDataTable";
import { imageColumns } from "../Columns/ImageColumns";
import { RefreshCcw } from "lucide-react";

interface InfoImageProps {
  data?: any[];
  isLoading: boolean;
  onRefetch?: () => void;
}

export const InfoImage = ({ data, isLoading=false, onRefetch }: InfoImageProps) => {

  return (
    <>
      <div className="flex flex-wrap gap-2 justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold leading-6">
              Información de la imagen
            </h1>
          </div>
          <p className="text-zinc-400 text-xs">
            Información sobre la imagen del mapa.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            disabled={isLoading}
            onClick={() => onRefetch && onRefetch()}
            variant="outline"
            size="icon"
          >
            <RefreshCcw className={`w-5 h-5 text-zinc-400 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>
      <ImageDataTable
        data={data}
        isLoading={isLoading}
        columns={imageColumns}
      />
    </>
  );
};
