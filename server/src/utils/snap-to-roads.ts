import gmClient from "../lib/google-maps-client";
import { app } from "../server";
import type { EnvVars, Location } from "../types";

export const snapToRoads = async (waypoints: Location[]) => {
  const { GOOGLE_MAPS_API_KEY } = app.getEnvs<EnvVars>();

  const snappedPoints: Location[] = [];
  for (let i = 0; i < waypoints.length; i += 100) {
    const chunk = waypoints.slice(i, i + 100);

    const { data } = await gmClient.snapToRoads({
      params: {
        path: chunk,
        key: GOOGLE_MAPS_API_KEY,
        interpolate: true,
      },
    });

    if (snappedPoints) {
      data.snappedPoints.forEach((point) => {
        snappedPoints.push({
          lat: point.location.latitude,
          lng: point.location.longitude,
        });
      });
    }
  }

  return snappedPoints;
};
