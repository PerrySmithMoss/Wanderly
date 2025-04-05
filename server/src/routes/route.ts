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
      // duration passed in minutes
      const { duration, startLocation } = request.body;
      const targetDistance = (duration / 60) * AVERAGE_WALKING_SPEED_KMPH;

      // Generate initial waypoints
      let waypoints = generateWaypoints(startLocation, targetDistance);

      try {
        // Adjust waypoints to match the desired duration more accurately
        waypoints = await adjustWaypoints(
          waypoints,
          startLocation,
          duration * 60
        ); // duration in seconds

        // Generate the route based on adjusted waypoints
        const route = await generateCircularRoute(startLocation, waypoints);
        const totalDuration = route.reduce(
          (acc, step) => acc + step.duration / 60,
          0
        );

        response.send({ route, totalDuration });
      } catch (error) {
        console.error(error);
        response
          .status(500)
          .send("An error occurred while generating the route.");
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
