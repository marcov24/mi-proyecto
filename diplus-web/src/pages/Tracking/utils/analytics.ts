/* eslint-disable @typescript-eslint/no-explicit-any */
import type { ITruckTrackingData } from "../../../types/tracking";
import { differenceInMinutes, parseISO } from "date-fns";

export interface ZoneCluster {
  id: string;
  lat: number;
  lng: number;
  radius: number;
  type: 'consumption' | 'bottleneck';
  pointCount: number;
  avgValue: number; // Avg Fuel or Avg Speed
  units: number; // Unique trucks
  totalConsumption: number;
  totalDuration: number; // NEW: Total duration in minutes
  avgConsumption: number; // Avg consumption per stay
  avgDuration: number; // Avg duration per stay (in minutes)
  polygon?: { lat: number, lng: number }[]; // For displaying shape
  stays: StayDetail[]; // NEW: Detailed stays
}

export interface StayDetail {
  unit: string;
  entryTime: string;
  exitTime: string;
  durationMinutes: number;
  avgSpeed: number;
  fuelConsumption: number;
}



// Helper to calculate duration and consumption for a set of points
export const calculateMetrics = (points: ITruckTrackingData[]) => {
  if (points.length < 2) return { duration: 0, consumption: 0, stays: [] };

  // Group by unit
  const units: { [key: string]: ITruckTrackingData[] } = {};
  points.forEach(p => {
    if (!units[p.unit]) units[p.unit] = [];
    units[p.unit].push(p);
  });

  let totalMinutes = 0;
  let totalConsumption = 0;

  const stays: StayDetail[] = [];

  Object.values(units).forEach(unitPoints => {
    // Sort by time
    unitPoints.sort((a, b) => new Date(a.datetime).getTime() - new Date(b.datetime).getTime());

    let currentStayPoints: ITruckTrackingData[] = [];

    for (let i = 0; i < unitPoints.length; i++) {
      const p = unitPoints[i];

      if (currentStayPoints.length === 0) {
        currentStayPoints.push(p);
        continue;
      }

      const lastP = currentStayPoints[currentStayPoints.length - 1];
      const diff = differenceInMinutes(parseISO(p.datetime), parseISO(lastP.datetime));

      // If gap is small (<= 1 min), it's the same visit/stay
      if (diff <= 1) {
        currentStayPoints.push(p);
      } else {
        // Gap detected, close previous stay
        if (currentStayPoints.length > 1) {
          const first = currentStayPoints[0];
          const last = currentStayPoints[currentStayPoints.length - 1];
          const stayDuration = differenceInMinutes(parseISO(last.datetime), parseISO(first.datetime));

          // Consumption: Simple Last - First (per user request)
          const consumption = Math.max(0, (last.fuelMotor || 0) - (first.fuelMotor || 0));

          // Calculate avg speed
          const avgSpeed = currentStayPoints.reduce((s, x) => s + x.speed, 0) / currentStayPoints.length;

          stays.push({
            unit: first.unit,
            entryTime: first.datetime,
            exitTime: last.datetime,
            durationMinutes: stayDuration,
            avgSpeed,
            fuelConsumption: consumption
          });
        }
        // Start new stay
        currentStayPoints = [p];
      }
    }

    // Close final stay
    if (currentStayPoints.length > 1) {
      const first = currentStayPoints[0];
      const last = currentStayPoints[currentStayPoints.length - 1];
      const stayDuration = differenceInMinutes(parseISO(last.datetime), parseISO(first.datetime));

      let consumption = 0;
      for (let k = 0; k < currentStayPoints.length - 1; k++) {
        const p1 = currentStayPoints[k];
        const p2 = currentStayPoints[k + 1];
        const diff = (p2.fuelMotor || 0) - (p1.fuelMotor || 0);
        if (diff > 0 && diff < 50) {
          consumption += diff;
        }
      }

      const avgSpeed = currentStayPoints.reduce((s, x) => s + x.speed, 0) / currentStayPoints.length;

      stays.push({
        unit: first.unit,
        entryTime: first.datetime,
        exitTime: last.datetime,
        durationMinutes: stayDuration,
        avgSpeed,
        fuelConsumption: consumption
      });
    }

  });

  // Recalculate totals from stays
  totalConsumption = stays.reduce((s, x) => s + x.fuelConsumption, 0);
  totalMinutes = stays.reduce((s, x) => s + x.durationMinutes, 0);

  return { duration: totalMinutes, consumption: totalConsumption, stays };
}

// Helper to smooth a polyline using Moving Average
const smoothLine = (points: { lat: number, lng: number }[], windowSize: number = 3) => {
  if (points.length < windowSize) return points;
  const smoothed: { lat: number, lng: number }[] = [];

  for (let i = 0; i < points.length; i++) {
    let sumLat = 0;
    let sumLng = 0;
    let count = 0;

    for (let j = Math.max(0, i - Math.floor(windowSize / 2)); j < Math.min(points.length, i + Math.floor(windowSize / 2) + 1); j++) {
      sumLat += points[j].lat;
      sumLng += points[j].lng;
      count++;
    }
    smoothed.push({ lat: sumLat / count, lng: sumLng / count });
  }
  return smoothed;
};

// Helper to get a sorted line path (Polyline) using "Skeleton" Logic
// 1. Grid points to find centroids (collapse width).
// 2. Connect centroids using Greedy Nearest Neighbor.
// 3. Smooth the resulting line.
const getRouteLine = (points: ITruckTrackingData[]): { lat: number, lng: number }[] => {
  if (points.length < 2) return points.map(p => ({ lat: p.y, lng: p.x }));

  // Step 1: Grid Average (Centroids)
  // Grid size ~80 meters (approx 0.00072 deg) - User preferred this shape.
  const gridSize = 0.00072;
  const grid: { [key: string]: { sumX: number, sumY: number, count: number } } = {};

  points.forEach(p => {
    const gx = Math.floor(p.x / gridSize);
    const gy = Math.floor(p.y / gridSize);
    const key = `${gx},${gy}`;

    if (!grid[key]) grid[key] = { sumX: 0, sumY: 0, count: 0 };
    grid[key].sumX += p.x;
    grid[key].sumY += p.y;
    grid[key].count++;
  });

  const centroids = Object.values(grid).map(cell => ({
    x: cell.sumX / cell.count,
    y: cell.sumY / cell.count
  }));

  if (centroids.length < 2) return centroids.map(p => ({ lat: p.y, lng: p.x }));

  // Step 2: Nearest Neighbor Sort on Centroids
  const remaining = [...centroids];
  const sorted: { x: number, y: number }[] = [];

  // Start with point having min X (simple heuristic for start of route)
  remaining.sort((a, b) => a.x - b.x);
  sorted.push(remaining.shift()!);

  while (remaining.length > 0) {
    const current = sorted[sorted.length - 1];
    let nearestIdx = -1;
    let minD = Infinity;

    for (let i = 0; i < remaining.length; i++) {
      const p = remaining[i];
      const dist = (p.x - current.x) ** 2 + (p.y - current.y) ** 2;
      if (dist < minD) {
        minD = dist;
        nearestIdx = i;
      }
    }

    if (nearestIdx !== -1) {
      sorted.push(remaining[nearestIdx]);
      remaining.splice(nearestIdx, 1);
    } else {
      break;
    }
  }

  const rawLine = sorted.map(p => ({ lat: p.y, lng: p.x }));

  // Step 3: Smooth the line
  return smoothLine(rawLine, 3);
};

// Simple Grid-based clustering for performance
export const calculateZones = (
  data: ITruckTrackingData[],
  type: 'consumption' | 'bottleneck',
  maxSpeedThreshold: number = 5,
  bottleneckRadius: number = 200,
  consumptionThreshold: number = 5,
  minBottleneckSpeed: number = 0,
  maxLineLength: number = 2000 // CHANGED: Renamed from minLineLength, default 2km
): ZoneCluster[] => {
  if (!data.length) return [];

  // 1. Filter relevant points
  const thresholdPoints = data.filter(d => {
    if (d.x === 0 || d.y === 0) return false;
    if (type === 'consumption') {
      return true;
    } else {
      // Bottleneck: Must be slower than max threshold AND faster than min threshold
      return d.speed <= maxSpeedThreshold && d.speed >= minBottleneckSpeed;
    }
  });

  if (thresholdPoints.length === 0) return [];

  // 2. Cluster points (Grid System)
  const degPerMeter = 0.000009;
  const gridStep = type === 'consumption' ? 0.003 : (bottleneckRadius * degPerMeter);

  const clusters: { [key: string]: ITruckTrackingData[] } = {};

  thresholdPoints.forEach(p => {
    const gridX = Math.floor(p.x / gridStep);
    const gridY = Math.floor(p.y / gridStep);
    const key = `${gridX},${gridY}`;

    if (!clusters[key]) clusters[key] = [];
    clusters[key].push(p);
  });

  // 3. Process clusters
  const results: ZoneCluster[] = [];

  Object.keys(clusters).forEach(key => {
    const points = clusters[key];
    if (points.length < 10) return; // Noise filter

    const sumLat = points.reduce((abc, p) => abc + p.y, 0);
    const sumLng = points.reduce((abc, p) => abc + p.x, 0);
    const centerLat = sumLat / points.length;
    const centerLng = sumLng / points.length;

    const uniqueUnits = new Set(points.map(p => p.unit)).size;

    // Calculate metrics using Delta logic
    const { duration, consumption, stays } = calculateMetrics(points);

    // Filter out low consumption zones if looking for consumption
    if (type === 'consumption' && consumption < consumptionThreshold) return;

    // Filter by Line Length (Max Length Filter)
    let lengthMeters = 0;
    if (type === 'consumption') {
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      points.forEach(p => {
        minX = Math.min(minX, p.x);
        maxX = Math.max(maxX, p.x);
        minY = Math.min(minY, p.y);
        maxY = Math.max(maxY, p.y);
      });
      // Approx degrees to meters
      const dLat = (maxY - minY) / degPerMeter;
      const dLng = (maxX - minX) / degPerMeter;
      lengthMeters = Math.sqrt(dLat * dLat + dLng * dLng);

      // CHANGED LOGIC: Use maxLineLength as a CUTOFF (Hide clusters larger than X)
      // Or requests means "I want to filter out lines that are too long"? 
      // User said: "lo que queria esa para el polilyne era un maximos d elongitud no un minimo el minimo siemrpe sera solo necesito el maximos d elongitud"
      // Interpretation: Keep lines SMALLER than maxLineLength.
      if (lengthMeters > maxLineLength) return;
    }

    const avgVal = points.reduce((sum, p) => sum + p.speed, 0) / points.length;

    // Update Radius calculation for better visibility (smaller circles)
    const zoneRadius = type === 'consumption' ? 0 : 80 + (points.length * 0.2);

    // Calculate Polyline ONLY for consumption zones
    const polygon = type === 'consumption' ? getRouteLine(points) : undefined;

    results.push({
      id: `zone-${key}-${type}`,
      lat: centerLat,
      lng: centerLng,
      radius: zoneRadius,
      type,
      pointCount: points.length,
      avgValue: avgVal,
      units: uniqueUnits,
      totalConsumption: consumption,
      totalDuration: duration,
      avgConsumption: stays.length > 0 ? consumption / stays.length : 0,
      avgDuration: stays.length > 0 ? duration / stays.length : 0,
      polygon,
      stays
    });
  });

  return results.sort((a, b) => type === 'consumption' ? b.totalConsumption - a.totalConsumption : b.pointCount - a.pointCount).slice(0, 10);
};

export interface GeofenceStats {
  geofenceName: string;
  totalConsumption: number;
  avgConsumption: number;
  pointCount: number;
  unitCount: number;
  avgDuration: number;
}

export const analyzeGeofenceStats = (
  data: ITruckTrackingData[],
  geofenceList: any[] = []
): GeofenceStats[] => {
  const stats: { [key: string]: { points: ITruckTrackingData[]; units: Set<string> } } = {};

  // Initialize with known geofences
  geofenceList.forEach(g => {
    if (g.name) {
      stats[g.name] = { points: [], units: new Set() };
    }
  });

  data.forEach(d => {
    if (!d.geofenceName || d.geofenceName === 'Sin Geocerca') return;

    if (!stats[d.geofenceName]) {
      stats[d.geofenceName] = { points: [], units: new Set() };
    }

    stats[d.geofenceName].units.add(d.unit);
    stats[d.geofenceName].points.push(d);
  });

  const results: GeofenceStats[] = Object.keys(stats).map(name => {
    const s = stats[name];
    const { duration, consumption } = calculateMetrics(s.points);
    const unitCount = s.units.size;

    return {
      geofenceName: name,
      totalConsumption: consumption,
      avgConsumption: duration > 0 ? (consumption / (duration / 60)) : 0, // gal/hour estimate
      pointCount: s.points.length,
      unitCount: unitCount,
      avgDuration: unitCount > 0 ? duration / unitCount : 0
    };
  });

  return results.sort((a, b) => b.totalConsumption - a.totalConsumption).slice(0, 50);
};
