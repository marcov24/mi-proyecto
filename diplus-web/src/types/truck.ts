export interface ITruckGroupData {
  data: ITruckData[],
  groupedBy: string[]
}

export interface ITruck {
  nm: string,
  cls: number,
  id: number,
  mu: number,
  uacl: number
}

export interface ITruckData {
  totalFuel: number;
  avgFuel: number;
  avgTonnage: number;
  avgCycleTime: number;
  avgLoadedSpeed: number;
  avgEmptySpeed: number;
  avgSpeed: number;
  avgLdf: number;
  shift: "D" | "N";
  route: "Ruta_1" | "Ruta_2" | "Ruta_3",
  totalTonnage: number;
  totalLoadingTime: number;
  totalQueueTime: number;
  totalRecords: number;
  unit: string;
  date: string;
}

export interface ITruckDataGroupResponse {
  data: ITruckDataByGroup[];
  groupedBy: string[];
  stats: {
    avgRatio: number,
    stdRatio: number,
    avgRank: number,
    stdRank: number,
    avgSpeed: number,
    stdSpeed: number,
    avgFuel: number,
    stdFuel: number,
    totalFuel: number,
    totalRecords: number,
    validRatios: number,
    validRanks: number,
    validSpeeds: number,
    validFuels: number
  },
}

export interface ITruckDataByGroup {
  avgSpeed: number;
  avgFuel: number;
  avgDistance: number;
  avgDuration: number;
  avgTonnage: number;
  avgRatio: number;
  avgRank1: number;
  avgRank2: number;
  totalFuel: number;
  totalDistance: number;
  totalDuration: number;
  totalTonnage: number;
  firstTripStart: string;
  lastTripEnd: string;
  material: string;
  totalTrips: number;
  route: "Ruta_1" | "Ruta_2" | "Ruta_3";
  direction: string,
  unit: string;
  shiftDate: string;
  shift: "D" | "N";
  truckOperator: string;
  category: string;
  unitDescription: string;
}

export interface ITracingData {
  Grouping: string,
  durationIn: number,
  durationIn_min: string,
  durationIn_seg: string,
  totalTime: number,
  parking: number,
  parking_min: string,
  distance_m: string,
  avgSpeed: string,
  fuel: number;
  geofence: string,
  timeIn: {
    t: string,
    v: number,
    y: number,
    x: number,
    u: number
  },
  timeOut: {
    t: string,
    v: number,
    y: number,
    x: number,
    u: number
  },
  maxSpeed: {
    t: string,
    y: number,
    x: number,
    u: number
  },
  unit: string,
  timeIn_dt: string,
  timeIn_x: number,
  timeIn_y: number,
  timeOut_dt: string,
  timeOut_x: number,
  timeOut_y: number,
  index: number,
  origen: string,
  destino: string,
  direction: string,
  timeIn_en_origen: boolean,
  timeIn_en_destino: boolean,
  timeOut_en_origen: boolean,
  timeOut_en_destino: boolean
}

export interface ITruckResume {
  Grouping: string,
  parking_min: number,
  engineHour_min: number,
  distance_m: string,
  fuel: number,
  distance: number,
  avgSpeed: number,
  maxSpeed: number,
}

export interface ITruckStatusORF {
  caudal_flow: string
  coordinates: {
    t: string,
    u: number,
    x: number
    y: number
  }
  fuel_motor: string,
  geofenceId: number,
  horas_motor: string,
  input_flow: string,
  lastCoordinates: {
    x: string,
    y: string
  },
  lastSeen: string,
  lastSeenLocation: {
    location: string,
    geofenceId: number,
    ubicationType: string
  },
  location: string,
  output_flow: string,
  speed: string,
  status: string,
  time: string,
  ubicationType: string,
  unit: string
}