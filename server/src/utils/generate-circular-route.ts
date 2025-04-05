import { TravelMode } from "@googlemaps/google-maps-services-js";
import gmClient from "../lib/google-maps-client";

import type { EnvVars, Location, Route } from "../types";
import { app } from "../server";

export const generateCircularRoute = async (
  startLocation: Location,
  waypoints: Location[]
) => {
  const { GOOGLE_MAPS_API_KEY } = app.getEnvs<EnvVars>();

  // Format waypoints for Google Maps API
  const formattedWaypoints = waypoints.map(
    (point) => `${point.lat},${point.lng}`
  );

  const directionsResponse = await gmClient.directions({
    params: {
      origin: `${startLocation.lat},${startLocation.lng}`,
      destination: `${startLocation.lat},${startLocation.lng}`,
      waypoints: formattedWaypoints,
      optimize: true, // Let Google optimize the waypoint order
      mode: TravelMode.walking,
      key: GOOGLE_MAPS_API_KEY,
    },
  });

  if (directionsResponse.data.status !== "OK") {
    console.error("Google Maps API Error:", directionsResponse.data.status);
    throw new Error(
      `Error fetching directions: ${directionsResponse.data.status}`
    );
  }

  // Extract all route points to create a smooth polyline
  const route: Route[] = [];
  const legs = directionsResponse.data.routes[0].legs;

  let totalDuration = 0;

  // Extract all steps from all legs
  legs.forEach((leg) => {
    totalDuration += leg.duration.value;

    leg.steps.forEach((step) => {
      // Add start location of each step
      route.push({
        lat: step.start_location.lat,
        lng: step.start_location.lng,
        duration: step.duration.value,
      });

      // Add polyline points if available for smoother routes
      if (step.polyline && step.polyline.points) {
        const decodedPath = decodePolyline(step.polyline.points);
        decodedPath.forEach((point) => {
          route.push({
            lat: point.lat,
            lng: point.lng,
            duration: 0, // Duration is already accounted for in step
          });
        });
      }
    });

    // Add the end location of the last step in the leg if not already added
    const lastStep = leg.steps[leg.steps.length - 1];
    route.push({
      lat: lastStep.end_location.lat,
      lng: lastStep.end_location.lng,
      duration: 0, // Duration already accounted for
    });
  });

  return route;
};

function decodePolyline(encoded: string) {
  const points = [];
  let index = 0,
    lat = 0,
    lng = 0;

  while (index < encoded.length) {
    let b,
      shift = 0,
      result = 0;

    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);

    const dlat = result & 1 ? ~(result >> 1) : result >> 1;
    lat += dlat;

    shift = 0;
    result = 0;

    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);

    const dlng = result & 1 ? ~(result >> 1) : result >> 1;
    lng += dlng;

    points.push({
      lat: lat * 1e-5,
      lng: lng * 1e-5,
    });
  }

  return points;
}
