import { EARTH_RADIUS_KM, MAX_WAYPOINTS } from "../constants";
import type { Location } from "../types";

export const generateWaypoints = (
  startLocation: Location,
  targetDistance: number
) => {
  const waypoints = [];
  const angleIncrement = (2 * Math.PI) / MAX_WAYPOINTS;
  const radius = targetDistance / Math.PI;

  for (let i = 0; i < MAX_WAYPOINTS; i++) {
    const angle = i * angleIncrement;
    const latOffset =
      (radius * Math.cos(angle)) / (EARTH_RADIUS_KM * (Math.PI / 180));
    const lngOffset =
      (radius * Math.sin(angle)) /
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
