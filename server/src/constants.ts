export const envSchema = {
  type: "object",
  required: ["PORT", "GOOGLE_MAPS_API_KEY", "CORS_ORIGIN"],
  properties: {
    PORT: {
      type: "number",
    },
    CORS_ORIGIN: {
      type: "string",
    },
    GOOGLE_MAPS_API_KEY: {
      type: "string",
    },
  },
};

export const AVERAGE_WALKING_SPEED_KMPH = 5; // Average walking speed in km/h
export const MAX_WAYPOINTS = 25; // Maximum waypoints to stay within API limits (25 + 1 origin + 1 destination)
export const EARTH_RADIUS_KM = 6371; // Radius of the Earth in kilometers
