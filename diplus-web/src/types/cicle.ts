export interface ICicleData {
  id: number;
  grouping: string;
  parking: number;
  parkingSeg: number;
  totalTime: number;
  totalTimeSeg: number;
  durationIn: number;
  durationInSeg: number;
  durationInMin: number;
  totalTimeMin: number;
  parkingMin: number;
  distanceM: number;
  avgSpeed: number;
  maxSpeed: IMaxSpeedData;
  speedFullMiski: number;
  speedEmptyMph: number;
  fuel: number;
  geofence: string;
  timeIn: ILocationData;
  timeOut: ILocationData;
  timeInDt: string;
  timeInX: number;
  timeInY: number;
  timeOutDt: string;
  timeOutX: number;
  timeOutY: number;
  durationMin: number;
  durationSeg: number;
  origen: string;
  destino: string;
  direction: string;
  route: string;
  unit: string;
  truckOperator: string;
  excavOperator: string;
  equipo: string;
  trip: string;
  tonnage: number;
  tonnageSinCarryback: number;
  carryBack: number;
  isExtraLoad: boolean;
  shift: "D" | "N"; // Más específico para turnos
  shiftDate: string;
  excav: string;
  grade: string;
  dumpLocation: string;
  loadLocation: string;
  material: string;
  category: "Mineral" | "Waste" | string; // Permite otros valores
  dmt: number;
  fullDmt: number;
  startTrip: string; 
  endTrip: string; 
  tripId: number;
  ratio: number;
  rank1: number;
  rank2: number;
  createdAt: string; 
  updatedAt: string; 
  unitDescription: string;
}

export interface ICicleTripData {
  arriveTimestamp: string;
  arriveTimestampLoad: string;
  assignTimestamp: string;
  carryback: number;
  createdAt: string;
  dateMonthStr: string;
  datetime: string;
  datetimeMining: string;
  datetimeMiningStr: string;
  datetimeStr: string;
  day: number;
  dayHourStr: string;
  dayName: string;
  dmt: number;
  dmtVacio: number;
  dumpLocation: string;
  dumpingTimestamp: string;
  emptyTimestamp: string;
  emptyTimestampShift: string;
  emptyTravelDuration: number;
  emptyTravelDurationTd: string;
  eqmttype: string;
  equivalentFlatHaulDistanceLoad: number;
  excav: string;
  excavOperatorName: string;
  fuelArrivingDump: number;
  fuelDumping: number;
  fuelEmptyTravel: number;
  fuelFullTravel: number;
  fuelLoading: number;
  fuelSpotting: number;
  fuelWaitingQueue: number;
  fullTimestamp: string;
  fullTravelDuration: number;
  grade: string;
  gradeId: string;
  groupSupSup: string;
  idFecha: string;
  isExtraload: boolean;
  loadLocation: string;
  loadingTime: number;
  loadingTimestamp: string;
  materialType: string;
  month: number;
  queueTime: number;
  queueTimeLoad: number;
  shift: "D" | "N";
  shiftId: number;
  shovelIdleTimeLoad: number;
  spotTime: number;
  spotTimeLoad: number;
  spottingTimestamp: string;
  tDescarga: number;
  timestamp: number;
  toneladasConCarryback: number;
  toneladasSinCarryback: number;
  totalDuration: number;
  totalFuel: number;
  trip: string;
  truck: string;
  truckIdleTimeLoad: number;
  truckOperatorName: string;
  turno: string;
  velLLeno: number;
  velVacio: number;
  year: number;
}

export interface ICicleTripDataRaw {
  arriveTimestamp: string; 
  arriveTimestampLoad: string; 
  assignTimestamp: string; 
  carryback: number;
  createdAt: string; 
  dmt: number;
  dmtVacio: number;
  dumpLocation: string;
  dumpingTimestamp: string; 
  emptyTimestamp: string; 
  emptyTravelDuration: number | null;
  eqmtType: string;
  equivalentFlatHaulDistanceLoad: number;
  excav: string;
  excavOperatorName: string;
  fullTimestamp: string; 
  fullTravelDuration: number;
  grade: string;
  gradeId: string;
  groupSupSup: string;
  id: number;
  idFecha: string;
  loadLocation: string;
  loadingTime: number;
  loadingTimestamp: string; 
  materialType: string;
  queueTime: number;
  queueTimeLoad: number;
  shiftId: number;
  shovelIdleTimeLoad: number;
  spotTime: number | null;
  spotTimeLoad: number;
  spottingTimestamp: string; 
  tDescarga: number;
  toneladasConCarryback: number;
  toneladasSinCarryback: number;
  truck: string;
  truckIdleTimeLoad: number;
  truckOperatorName: string;
  turno: string;
  velLleno: number;
  velVacio: number;
}

export interface ICicleTripDataRawWithShift extends ICicleTripDataRaw {
  shift: "dia" | "noche";
}

export interface ILocationData {
  t: string;
  u: number;
  v?: number;
  x: number;
  y: number;
}

export interface IMaxSpeedData {
  t: string;
  u: number;
  x: number;
  y: number;
}

export type ICicleDataGeneral = {
  totalFuel: number;
  toneladasConCarryback: number;
  equivalentFlatHaulDistanceLoad: number;
  totalDuration: number;
  velLLeno: number;
  velVacio: number;
  fuelFullTravel: number;
  fuelEmptyTravel: number;
  fuelDumping: number;
  fuelLoading: number;
  fuelSpotting: number;
  fuelWaitingQueue: number;
  fuelArrivingDump: number;
  datetime: string;
  timestamp: string;
  toneladasSinCarryback: number;
  truck: string;
  carryback: number;
  emptyTravelDuration: number;
  fullTravelDuration: number;
  loadingTime: number;
  queueTimeLoad: number;
  spotTimeLoad: number;
  queueTime: number;
  tDescarga: number;
  dmt: number;
  dmtVacio: number;
};

export interface ITruckCycleGruped {
  _avg: {
    totalFuel: number,
    totalDuration: number,
    emptyTravelDuration: number,
    fullTravelDuration: number,
    tDescarga: number,
    toneladasConCarryback: number,
    toneladasSinCarryback: number,
    carryback: number,
    loadingTime: number,
    fuelEmptyTravel: number,
    fuelWaitingQueue: number,
    fuelSpotting: number,
    fuelLoading: number,
    fuelFullTravel: number,
    fuelArrivingDump: number
  },
  _sum: {
    totalFuel: number,
    totalDuration: number,
    emptyTravelDuration: number,
    fullTravelDuration: number,
    tDescarga: number,
    loadingTime: number,
    toneladasConCarryback: number,
    toneladasSinCarryback: number,
    carryback: number,
    fuelEmptyTravel: number,
    fuelWaitingQueue: number,
    fuelSpotting: number,
    fuelLoading: number,
    fuelFullTravel: number,
    fuelArrivingDump: number
  },
  _count: {
    id: number
  },
  datetimeStr: string,
  dayHourStr: string;
  truck: string,
  shift: "N" | "D",
}

export type SummaryItem = {
  truckLoad: number;
  personal: number;
  production: number;
  material: number;
  external: number;
  leftovers: number;
  trips: number;
};