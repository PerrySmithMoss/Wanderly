import gmClient from "../lib/google-maps-client";

import type { Location } from "../types";

export const generateCircularRoute = async (
  startLocation: Location,
  waypoints: Location[],
  gmKey: string
) => {
  const directionsResponse = await gmClient.directions({
    params: {
      origin: `${startLocation.lat},${startLocation.lng}`,
      destination: `${startLocation.lat},${startLocation.lng}`,
      waypoints,
      key: gmKey,
    },
  });

  if (directionsResponse.data.status !== "OK") {
    console.error(directionsResponse.data);
    throw new Error("Error fetching directions from Google Maps API");
  }

  const route = directionsResponse.data.routes[0].legs[0].steps.map(
    (step: { start_location: Location }) => ({
      lat: step.start_location.lat,
      lng: step.start_location.lng,
    })
  );

  return route;
};
