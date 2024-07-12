import { FastifyRequest, FastifyInstance } from "fastify";
import { EnvVars, Location } from "../types";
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
      const { GOOGLE_MAPS_API_KEY } = app.getEnvs<EnvVars>();

      const distance = (duration / 60) * AVERAGE_WALKING_SPEED_KMPH; // Distance in km
      const radius = distance / (2 * Math.PI); // Radius of the circular route
      const waypoints = generateWaypoints(startLocation, radius);

      try {
        const route = await generateCircularRoute(
          startLocation,
          waypoints,
          GOOGLE_MAPS_API_KEY
        );

        response.send({ route });
      } catch (error) {
        console.error(error);
        response
          .status(500)
          .send("An error occurred while generating the route.");
      }
    }
  );
}
