export interface EnvVars {
  GOOGLE_MAPS_API_KEY: string;
  PORT: number;
  CORS_ORIGIN: string;
}

export interface Location {
  lat: number;
  lng: number;
}
