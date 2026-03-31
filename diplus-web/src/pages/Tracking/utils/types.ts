/* eslint-disable @typescript-eslint/no-explicit-any */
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

export interface PendingGeofence {
  tempId: string;
  type: 'polygon' | 'polyline' | 'circle';
  coords: [number, number][];
  layer: any;
  name: string;
  category: string;
  color: string;
  radius: number;
}

export interface GeofenceItem {
  id: string;
  name: string;
  coords: [number, number][];
  createdAt: Date;
  color: string;
  type?: string;
  radius?: number;
}

export interface CompareValues {
  min: number;
  medium: number;
  max: number;
}

export interface MapConfig {
  centerLat: number;
  centerLng: number;
  imageUrl: string;
  imageScale: number;
  zoom: number;
}

export interface TripSelection {
  unit: string;
  startTime: string;
  endTime: string;
  operator?: string;
  tripIndex: number;
}