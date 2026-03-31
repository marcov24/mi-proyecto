import { RefreshCcw } from "lucide-react";

export const RefresButton = ({
  isLoading,
  isFetching = false, // opcional con valor por defecto
  refetch,
  showText = true,
  className = "",
}: {
  isLoading: boolean;
  isFetching?: boolean;
  refetch: () => void;
   showText?: boolean;
  className?: string;
}) => {
  const loadingState = isLoading || isFetching;

  return (
    <button
      onClick={() => refetch()}
      disabled={loadingState}
      type="button"
      className={`flex items-center gap-1.5 bg-blue-500/[0.08] text-blue-500 px-3 py-1 rounded-lg text-[11px] font-medium focus:border-blue-500 focus:outline-none disabled:opacity-50 h-7 cursor-pointer hover:bg-blue-500 hover:text-white transition-all ease-out duration-200 active:scale-90 disabled:cursor-not-allowed disabled:pointer-events-none disabled:select-none min-w-26 select-none ${className}`}
    >
      <RefreshCcw className={`size-3.5 ${loadingState ? "animate-spin" : ""}`} />
      {showText && (loadingState ? "Cargando..." : "Recargar")}
    </button>
  );
};
