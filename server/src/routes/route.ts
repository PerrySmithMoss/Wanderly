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

        const waypoints = generateWaypoints(startLocation, targetDistance);

        const routeData = await generateCircularRoute(startLocation, waypoints);
        const { route, instructions } = routeData;

        const totalDuration =
          route.reduce((acc, point) => acc + (point.duration || 0), 0) / 60; // Convert to minutes

        response.send({
          route,
          instructions,
          totalDuration,
          waypoints,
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
