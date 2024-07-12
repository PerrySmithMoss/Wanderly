import type { Location } from "../types";

export const generateWaypoints = (startLocation: Location, radius: number) => {
  const waypoints = [];
  const numPoints = 8; // Number of waypoints to create a circular route

  for (let i = 0; i < numPoints; i++) {
    // Generate a random angle and distance for each waypoint
    const angle = Math.random() * 2 * Math.PI;
    const randomRadius = radius * (0.5 + Math.random() * 0.5); // Random radius between 50% and 100% of the original radius
    const latOffset = (randomRadius * Math.cos(angle)) / 111.32; // Convert km to latitude
    const lngOffset =
      (randomRadius * Math.sin(angle)) /
      (111.32 * Math.cos(startLocation.lat * (Math.PI / 180))); // Convert km to longitude

    waypoints.push({
      lat: startLocation.lat + latOffset,
      lng: startLocation.lng + lngOffset,
    });
  }

  return waypoints;
};
