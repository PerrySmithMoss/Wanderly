import { EARTH_RADIUS_KM, MAX_WAYPOINTS } from "../constants";
import type { Location } from "../types";

export const generateWaypoints = (
  startLocation: Location,
  targetDistance: number
) => {
  const waypoints = [];
  const numberOfPoints = Math.min(MAX_WAYPOINTS, 5); // Fewer points for better routing
  const angleIncrement = (2 * Math.PI) / numberOfPoints;
  const radius = targetDistance / (2 * Math.PI); // Adjusted for realistic walking

  // Add some randomness to make the route more interesting
  const randomStartAngle = Math.random() * 2 * Math.PI;

  for (let i = 0; i < numberOfPoints; i++) {
    const angle = randomStartAngle + i * angleIncrement;
    // Add some random variation to the radius
    const adjustedRadius = radius * (0.7 + Math.random() * 0.6);

    const latOffset =
      (adjustedRadius * Math.cos(angle)) / (EARTH_RADIUS_KM * (Math.PI / 180));
    const lngOffset =
      (adjustedRadius * Math.sin(angle)) /
      (EARTH_RADIUS_KM *
        Math.cos((startLocation.lat * Math.PI) / 180) *
        (Math.PI / 180));

    waypoints.push({
      lat: startLocation.lat + latOffset,
      lng: startLocation.lng + lngOffset,
    });
  }

  return waypoints;
};
