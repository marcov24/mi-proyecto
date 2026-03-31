export interface FilterProps {
  startDate: string;
  endDate: string;
  compareField: string;
  unit: string;
  min: number;
  max: number;
  geofenceId?: string | string[];
  loadStatus?: "all" | "full" | "empty";
  groupSupSup?: "all" | "Mineral" | "Esteril" | "Desconocido";
  materialType?: string;
  turno?: "all" | "D" | "N";
}

// ... (keep middle same) ...

export interface ITruckDescription {
  nm: string,
  cls: 2,
  id: 29320444,
  mu: 3,
  uacl: 19327369763
}

export interface TruckData {
  unit: string;
  speed: number;
  time: string;
  status: string;
  coordinates: {
    x: number;
    y: number;
  };
}

export interface ITruckTrackingData {
  id: number,
  speed: number,
  coordinates: string,
  time: string,
  fuelMotor: number,
  hoursMotor: number,
  caudalFlow: number,
  inputFlow: number,
  outputFlow: number,
  datetime: string,
  x: number,
  y: number,
  unit: string,
  createdAt: string,
  updatedAt: string,
  route: null,
  geofenceName: string,
  geofenceId: string,
  operator: string,
  turno: "D" | "N",
  loadStatus: "full" | "empty",
  materialType?: string;
  groupSupSup?: "Mineral" | "Esteril";
  toneladasConCarryback?: number,
  toneladasSinCarryback?: number,
  cycleId?: number,
}

export interface TruckRoutes {
  id: number;
  n: string;
  b: {
    min_x: number;
    min_y: number;
    max_x: number;
    max_y: number;
    cen_x: number;
    cen_y: number;
  };
  p: {
    x: number;
    y: number;
    r: number;
  }[];
}

export interface TruckPosition {
  position: [number, number];
  timestamp: number;
  speed: number;
  status: string;
  coordinates: {
    x: number;
    y: number;
  };
}

export interface TruckHistory {
  [unit: string]: TruckPosition[];
}

export type GeometryType = "circle" | "polyline" | "polygon" | "unknown";

export interface StayData {
  unit: string;
  geofenceName: string;
  geofenceId: string;
  cycleId: number;
  startTime: Date;
  endTime: Date;
  durationSeconds: number;
  avgSpeed: number;
  totalConsumption: number;
  idleTimeSeconds: number;
  idleConsumption: number;
  pointCount: number;
  operator: string;
  loadStatus: string;
  toneladasConCarryBack: number;
  toneladasSinCarryBack: number;
  groupSupSup?: "Mineral" | "Esteril" | "Desconocido" | string;
  materialType: string;
  turno: string;
}
