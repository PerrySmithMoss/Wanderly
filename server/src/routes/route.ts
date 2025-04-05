import { FastifyRequest, FastifyInstance } from "fastify";
import { Location } from "../types";
import { AVERAGE_WALKING_SPEED_KMPH } from "../constants";
import { generateWaypoints, generateCircularRoute } from "../utils";

export default async function (app: FastifyInstance) {
  app.post(
    "/generate",
    async (
      request: FastifyRequest<{
        Body: { duration: number; startLocation: Location };
      }>,
      response
    ) => {
      try {
        // duration passed in minutes
        const { duration, startLocation } = request.body;
        const targetDistance = (duration / 60) * AVERAGE_WALKING_SPEED_KMPH;

        // Generate initial waypoints (fewer but more optimized)
        const waypoints = generateWaypoints(startLocation, targetDistance);

        // Generate the route based on waypoints
        const route = await generateCircularRoute(startLocation, waypoints);

        // Calculate total duration
        const totalDuration =
          route.reduce((acc, point) => acc + (point.duration || 0), 0) / 60; // Convert to minutes

        response.send({
          route,
          totalDuration,
          waypoints, // Useful for debugging
        });
      } catch (error) {
        console.error("Route generation error:", error);
        response
          .status(500)
          .send({ error: "An error occurred while generating the route." });
      }
    }
  );
}

// Function to adjust waypoints to meet the desired duration
const adjustWaypoints = async (
  waypoints: Location[],
  startLocation: Location,
  desiredDuration: number
) => {
  let adjustedWaypoints = [...waypoints];
  let adjustmentFactor = 0.0001; // Small adjustment factor
  let iterations = 0;

  while (iterations < 20) {
    const route = await generateCircularRoute(startLocation, adjustedWaypoints);
    const actualDuration = route.reduce((acc, step) => acc + step.duration, 0);
    const durationDifference = actualDuration - desiredDuration;

    if (Math.abs(durationDifference) <= 60) break; // within 1 minute

    const adjustment =
      durationDifference > 0 ? -adjustmentFactor : adjustmentFactor;
    adjustedWaypoints = adjustedWaypoints.map((waypoint) => ({
      ...waypoint,
      lat: waypoint.lat + adjustment,
      lng: waypoint.lng + adjustment,
    }));

    iterations++;
  }

  return adjustedWaypoints;
};
