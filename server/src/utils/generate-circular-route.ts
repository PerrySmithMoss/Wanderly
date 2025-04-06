import {
  TravelMode,
  UnitSystem,
  Language,
  RouteLeg,
} from "@googlemaps/google-maps-services-js";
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
      optimize: true,
      mode: TravelMode.walking,
      key: GOOGLE_MAPS_API_KEY,
      language: Language.en_GB,
      alternatives: false,
      units: UnitSystem.metric, //distances in meters
    },
  });

  if (directionsResponse.data.status !== "OK") {
    console.error("Google Maps API Error:", directionsResponse.data.status);
    throw new Error(
      `Error fetching directions: ${directionsResponse.data.status}`
    );
  }

  // Extract navigation instructions
  const instructions = extractInstructions(
    directionsResponse.data.routes[0].legs
  );

  // Extract all route points to create a smooth polyline
  const route: Route[] = [];
  const legs = directionsResponse.data.routes[0].legs;

  let totalDuration = 0;
  let totalDistance = 0;

  // Extract all steps from all legs
  legs.forEach((leg) => {
    totalDuration += leg.duration.value;
    totalDistance += leg.distance.value;

    leg.steps.forEach((step) => {
      // Add start location of each step
      route.push({
        lat: step.start_location.lat,
        lng: step.start_location.lng,
        duration: step.duration.value,
        distance: step.distance.value,
      });

      // Add polyline points if available for smoother routes
      if (step.polyline && step.polyline.points) {
        const decodedPath = decodePolyline(step.polyline.points);
        decodedPath.forEach((point) => {
          route.push({
            lat: point.lat,
            lng: point.lng,
            duration: 0, // Duration is already accounted for in step
            distance: 0, // Distance is already accounted for in step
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
      distance: 0, // Distance already accounted for
    });
  });

  return {
    route,
    instructions,
    totalDuration,
    totalDistance,
  };
};

// Helper function to extract navigation instructions from legs
function extractInstructions(legs: RouteLeg[]) {
  const instructions = [];

  // Start instruction
  instructions.push({
    text: "Start your journey",
    distance: 0,
    duration: 0,
    maneuver: "start",
  });

  // Process all legs and their steps
  legs.forEach((leg, legIndex) => {
    leg.steps.forEach((step, _stepIndex) => {
      // Extract the maneuver type
      let maneuver = "straight";

      if (step.maneuver) {
        // Google Maps maneuvers like "turn-right", "turn-left", etc.
        maneuver = step.maneuver.split("-")[1] || step.maneuver;
      } else {
        // Try to infer from the HTML instructions
        const instruction = step.html_instructions.toLowerCase();
        if (instruction.includes("right")) {
          maneuver = "right";
        } else if (instruction.includes("left")) {
          maneuver = "left";
        } else if (instruction.includes("u-turn")) {
          maneuver = "uturn";
        }
      }

      // Clean up the HTML instruction
      const text = step.html_instructions.replace(/<[^>]*>/g, " ").trim();

      instructions.push({
        text: text,
        distance: step.distance.value,
        duration: step.duration.value,
        maneuver: maneuver,
        start_location: {
          lat: step.start_location.lat,
          lng: step.start_location.lng,
        },
        end_location: {
          lat: step.end_location.lat,
          lng: step.end_location.lng,
        },
      });
    });

    // Add leg summary information if there's more than one leg
    if (legs.length > 1 && legIndex < legs.length - 1) {
      instructions.push({
        text: `Continue to next segment${
          leg.end_address ? ` at ${leg.end_address}` : ""
        }`,
        distance: 0,
        duration: 0,
        maneuver: "waypoint",
      });
    }
  });

  instructions.push({
    text: "You have reached your destination",
    distance: 0,
    duration: 0,
    maneuver: "finish",
  });

  return instructions;
}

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
