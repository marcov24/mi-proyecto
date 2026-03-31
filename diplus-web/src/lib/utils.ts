import { clsx } from "clsx";
import { twMerge } from "tailwind-merge"

export function redondear(valor: number) {
  if (valor > 1000) {
    return Math.round(valor);
  } else {
    return Number(valor.toFixed(2));
  }
}

export function roundAndFormat(valor: number) {
  let resultado: number;

  if (valor > 1000) {
    resultado = Math.round(valor);
  } else {
    resultado = Number(valor.toFixed(2));
  }

  return resultado.toLocaleString("es-MX");
}

export function cn(...inputs: (string | undefined | null)[]) {
  return twMerge(clsx(inputs.filter(Boolean)));
}


export function divide(valor: number) {
  return valor / 10;
}

export const formatLabelWithPoints = (value: number | null | undefined, totalPoints: number) => {
  if (value === null || value === undefined) return "";

  if (totalPoints > 26) {
    if (value >= 1_000_000) return (value / 1_000_000).toFixed(totalPoints > 50 ? 0 : 1) + "M";
    if (value >= 1_000) return (value / 1_000).toFixed(totalPoints > 50 ? 0 : 1) + "K";
  }

  return roundAndFormat(value);
};

export const getDefaultShift = () => {
  const hour = new Date().getHours();
  return (hour >= 7 && hour < 19) ? "D" : "N";
};

export const formatMinutesToHours = (minutes: number) => {
  if (minutes < 1) {
    return `${Math.round(minutes * 60)} s`;
  }

  const hrs = Math.floor(minutes / 60);
  const mins = Math.floor(minutes % 60);
  const secs = Math.round((minutes * 60) % 60);

  if (hrs > 0) {
    return mins > 0 ? `${hrs} h ${mins} min` : `${hrs} h`;
  }

  return secs > 0 ? `${mins} min ${secs} s` : `${mins} min`;
};

export const formatShortDate = (dateString?: string) => {
  if (!dateString) return "-";

  const date = new Date(dateString);
  if (isNaN(date.getTime())) return "-";

  return date
    .toLocaleString("es-ES", {
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "short",
    })
    .replace(".", "") // quitar punto del mes
    .toLowerCase();
};


export const PALETTE = [
  '#0c8dfe',
  '#0d2999',
  '#ff0000', // rojo
  '#00ff00', // verde
  '#0000ff', // azul
  '#ffff00', // amarillo
  '#ff8000', // naranja
  '#8000ff', // morado
  '#00ffff', // cian
  '#ff00ff', // magenta
  '#80ff00', // lima
  '#0080ff', // celeste
  '#ff0080', // rosa
  '#00ff80', // menta
  '#ffbf00', // dorado
  '#8080ff', // lavanda
  '#ff8080', // salmón
  '#80ff80', // verde claro
  '#80ffff', // azul claro
  '#ffff80', // amarillo claro
  '#ff80ff', // rosa claro
  '#c0c0c0', // gris
];

