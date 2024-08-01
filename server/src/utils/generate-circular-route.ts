import { TravelMode } from "@googlemaps/google-maps-services-js";
import gmClient from "../lib/google-maps-client";

import type { EnvVars, Location } from "../types";
import { app } from "../server";

export const generateCircularRoute = async (
  startLocation: Location,
  waypoints: Location[]
) => {
  const { GOOGLE_MAPS_API_KEY } = app.getEnvs<EnvVars>();

  const directionsResponse = await gmClient.directions({
    params: {
      origin: `${startLocation.lat},${startLocation.lng}`,
      destination: `${startLocation.lat},${startLocation.lng}`,
      waypoints,
      mode: TravelMode.walking,
      key: GOOGLE_MAPS_API_KEY,
    },
  });

  if (directionsResponse.data.status !== "OK") {
    console.error(directionsResponse.data);
    throw new Error("Error fetching directions from Google Maps API");
  }

  const steps = directionsResponse.data.routes[0].legs[0].steps;
  const route = steps.map((step: { start_location: Location }) => ({
    lat: step.start_location.lat,
    lng: step.start_location.lng,
  }));
  const totalDuration = steps.reduce(
    (acc, step) => acc + step.duration.value / 60, // convert to minutes
    0
  );

  return { route, totalDuration };
};
