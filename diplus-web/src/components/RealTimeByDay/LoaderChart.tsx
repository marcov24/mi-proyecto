import { Loader } from "lucide-react";

interface LoaderChartProps {
    className?: string;
  }
  
  export default function LoaderChart({ className = "w-full h-full" }: LoaderChartProps) {
    return (
      <div
        className={` bg-zinc-100 animate-pulse flex flex-col items-center justify-center rounded-2xl ${className}`}
      >
        <Loader className="size-4 text-zinc-400 animate-spin" />
        <span className="font-semibold text-center text-[8.5px] text-zinc-300 leading-none pt-1.5">
          Cargando
        </span>
      </div>
    );
  }
  