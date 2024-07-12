export const AVERAGE_WALKING_SPEED_KMPH = 5; // Average walking speed in km/h

export const envSchema = {
  type: "object",
  required: ["PORT", "GOOGLE_MAPS_API_KEY"],
  properties: {
    PORT: {
      type: "number",
    },
    GOOGLE_MAPS_API_KEY: {
      type: "string",
    },
  },
};
