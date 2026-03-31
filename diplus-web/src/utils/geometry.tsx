export const getLowestPoint = (points: [number, number][]): [number, number] => {
  if (points.length === 0) return [0, 0];
  let lowestPoint = points[0];
  let lowestLat = points[0][0];
  points.forEach(point => {
    if (point[0] < lowestLat) {
      lowestLat = point[0];
      lowestPoint = point;
    }
  });
  return lowestPoint;
};