import { FastifyRequest, FastifyInstance } from "fastify";
import { Location } from "../types";
import { AVERAGE_WALKING_SPEED_KMPH } from "../constants";
import { generateCircularRoute, generateWaypoints } from "../utils";

export default async function (app: FastifyInstance) {
  app.post(
    "/generate",
    async (
      request: FastifyRequest<{
        Body: { duration: number; startLocation: Location };
      }>,
      response
    ) => {
      // duration is in minutes
      const { duration, startLocation } = request.body;
      const targetDistance = (duration / 60) * AVERAGE_WALKING_SPEED_KMPH; // Distance in km
      const waypoints = generateWaypoints(startLocation, targetDistance);

      try {
        // Convert waypoints to the nearest roads
        // TODO: figure out if this is worth it. It's currently causing an error because
        // it's generating too many waypoints
        // const waypointRoads = await snapToRoads(waypoints);

        const { route, totalDuration } = await generateCircularRoute(
          startLocation,
          waypoints
        );

        response.send({ data: { route, totalDuration } });
      } catch (error) {
        console.error(error);
        response
          .status(500)
          .send("An error occurred while generating the route.");
      }
    }
  );
}
