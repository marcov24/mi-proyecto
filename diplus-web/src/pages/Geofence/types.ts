export interface FilterProps {
  startDate: string;
  endDate: string;
  compareField: string;
  unit: string;
  min: number;
  max: number;
}

export interface IGeofenceDescription {
  nm: string,
  cls: number,
  id: number,
  mu: number,
  uacl: number
}

export interface GeofenceData {
  unit: string;
  speed: number;
  time: string;
  status: string;
  coordinates: {
    x: number;
    y: number;
  };
}

export interface IGeofenceTrackingData {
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
  loadStatus: "full" | "empty"
}

export interface GeofenceRoutes {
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
  };
}

export interface GeofencePosition {
  position: [number, number];
  timestamp: number;
  speed: number;
  status: string;
}

export interface GeofenceHistory {
  [unit: string]: GeofencePosition[];
}

export type GeometryType = 'Point' | 'Polygon' | 'Polyline';
