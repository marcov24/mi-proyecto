// Icons
import { MdGpsFixed, MdDashboard, MdOutlineDashboard } from "react-icons/md";
import { RiHistoryFill } from "react-icons/ri";
import { FaUserFriends, FaRegClock, FaHistory } from "react-icons/fa";
import { AiOutlineMonitor } from "react-icons/ai";
import { BsFillFuelPumpFill } from "react-icons/bs";
import type { IconType } from "react-icons/lib";
import { LuFuel } from "react-icons/lu";
import { SiRainmeter } from "react-icons/si";
// import { ChartColumnBig } from "lucide-react";

interface NavigationItem {
  label: string;
  href: string;
  icon?: IconType;
}

export const navMenuRT: NavigationItem[] = [
  {
    label: "Tracking",
    href: "/",
    icon: MdGpsFixed,
  },
]

export const dashboards: NavigationItem[] = [
  {
    label: "Dashboard Truck",
    href: "/truck/dashboard",
    icon: MdDashboard,
  },
]


export const trackingMenu: NavigationItem[] = [
  {
    label: "Tracking Histórico",
    href: "/tracking/historial",
    icon: RiHistoryFill,
  },
  {
    label: "Recorrido",
    href: "/tracking/playback",
    icon: RiHistoryFill,
  },
  {
    label: "Mapa de Calor",
    href: "/tracking/heatmap",
    icon: RiHistoryFill,
  },
  {
    label: "Resumen Temporal",
    href: "/tracking/summary",
    icon: RiHistoryFill,
  },
];

export const navigation: NavigationItem[] = [
  {
    label: "Dashboard Operador",
    href: "/operator/dashboard",
    icon: FaUserFriends,
  },
  {
    label: "Monitoreo de Ciclos Diario",
    href: "/cycles-day",
    icon: AiOutlineMonitor,
  },
  {
    label: "Monitoreo de Ciclos Mensual",
    href: "/cycles-monthly",
    icon: AiOutlineMonitor,
  },
];

export const dplusMenu: NavigationItem[] = [
  {
    label: "Recarga de Combustible",
    href: "/monthly-fuel-refill",
    icon: MdDashboard,
  },
  {
    label: "Consumo Diario",
    href: "/daily-fuel-consumption",
    icon: LuFuel,
  },
  {
    label: "Status nivel de combustible",
    href: "/fuel-level-status",
    icon: MdDashboard,
  },
  {
    label: "Nivel de Combustible Actual",
    href: "/real-time-fuel-chart",
    icon: LuFuel,
  },
  {
    label: "Nivel de Combustible Histórico",
    href: "/historical-fuel-chart",
    icon: LuFuel,
  },
  {
    label: "Consumo por Periodo",
    href: "/consumed-by-periods",
    icon: BsFillFuelPumpFill,
  },
  {
    label: "Resumen de Grifo",
    href: "/tap",
    icon: BsFillFuelPumpFill,
  },
  {
    label: "Consumo de Combustible",
    href: "/fuel-by-date",
    icon: SiRainmeter,
  },
]

export const othersMenu: NavigationItem[] = [
  {
    label: "Tabla GPS",
    href: "/dashboard/gps-bd",
    icon: MdGpsFixed,
  },
  {
    label: "Reporte Camion",
    href: "/dashboard/gps-report",
    icon: MdGpsFixed,
  },
]

export interface MenuSection {
  id: string;
  label: string;
  icon: IconType;
  items: NavigationItem[];
  allowedRoles?: string[];
}

export const menuSections: MenuSection[] = [
  {
    id: 'estadisticas',
    label: 'Estadísticas',
    icon: MdOutlineDashboard,
    items: dashboards,
  },
  {
    id: 'historical',
    label: 'GPS Histórico',
    icon: FaHistory,
    items: trackingMenu,
  },
  {
    id: 'Monitoreo',
    label: 'Monitoreo',
    icon: MdGpsFixed,
    items: navigation,
  },
  // {
  //   id: 'fuel',
  //   label: 'Combustible',
  //   icon: TbPresentationAnalytics,
  //   items: dplusMenu,
  // },
  {
    id: 'realtime',
    label: 'GPS en Tiempo Real',
    icon: FaRegClock,
    items: navMenuRT,
  },
  // {
  //   id: 'others',
  //   label: 'Otros',
  //   icon: MdMiscellaneousServices,
  //   items: othersMenu,
  // }
]
