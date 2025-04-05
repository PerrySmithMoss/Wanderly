import React, { useEffect, useState } from "react";
import {
  View,
  TextInput,
  Button,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Text,
} from "react-native";
import MapView, { Marker, Polyline, Region } from "react-native-maps";
import type { LatLng } from "../types";
import * as Location from "expo-location";

export default function HomeScreen() {
  const [duration, setDuration] = useState<string>("");
  const [region, setRegion] = useState<Region | undefined>(undefined);
  const [initialRegion, setInitialRegion] = useState<Region | undefined>(
    undefined
  );
  const [route, setRoute] = useState<LatLng[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const generateRoute = async () => {
    if (!duration || isNaN(Number(duration))) {
      Alert.alert("Error", "Please enter a valid duration in minutes");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const usersLocation = await getUsersCurrentLocation();
      const { latitude, longitude } = usersLocation.coords;

      const currentRegion = {
        latitude,
        longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      };

      setRegion(currentRegion);

      const response = await fetch(
        `${process.env.EXPO_PUBLIC_API_URL}/route/generate`,
        {
          headers: {
            "Content-Type": "application/json",
          },
          method: "POST",
          body: JSON.stringify({
            startLocation: { lat: latitude, lng: longitude },
            duration: Number(duration),
          }),
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`HTTP error! status: ${response.status}`, errorText);
        setError(`Failed to generate route: ${response.status}`);
        return;
      }

      const json = await response.json();
      console.log("Route generated successfully!", json.route.length, "points");

      if (json.route && json.route.length > 0) {
        setRoute(json.route);

        // Calculate the bounds of the route to set the map zoom appropriately
        let minLat = json.route[0].lat;
        let maxLat = json.route[0].lat;
        let minLng = json.route[0].lng;
        let maxLng = json.route[0].lng;

        json.route.forEach((point: LatLng) => {
          minLat = Math.min(minLat, point.lat);
          maxLat = Math.max(maxLat, point.lat);
          minLng = Math.min(minLng, point.lng);
          maxLng = Math.max(maxLng, point.lng);
        });

        // Add some padding
        const latDelta = (maxLat - minLat) * 1.5;
        const lngDelta = (maxLng - minLng) * 1.5;

        setRegion({
          latitude: (minLat + maxLat) / 2,
          longitude: (minLng + maxLng) / 2,
          latitudeDelta: Math.max(latDelta, 0.005),
          longitudeDelta: Math.max(lngDelta, 0.005),
        });
      } else {
        setError("No route points returned");
      }
    } catch (error) {
      console.error("Error generating route:", error);
      setError("An error occurred while generating the route");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegionChange = (newRegion: Region) => {
    setRegion(newRegion);
  };

  const getUsersCurrentLocation = async () =>
    await Location.getCurrentPositionAsync({});

  useEffect(() => {
    let subscriber: Location.LocationSubscription | null = null;

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Permission Denied",
          "Location permission is required to use this feature."
        );
        return;
      }

      subscriber = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 2000,
          distanceInterval: 4,
        },
        (location) => {
          const { latitude, longitude } = location.coords;
          const newRegion = {
            latitude,
            longitude,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          };
          setRegion(newRegion);
          if (!initialRegion) setInitialRegion(newRegion); // Set initial only once
        }
      );
    })();

    return () => {
      if (subscriber) subscriber.remove();
    };
  }, []);

  return (
    <View style={styles.container}>
      <MapView
        style={StyleSheet.absoluteFillObject}
        region={region}
        onRegionChangeComplete={handleRegionChange}
      >
        {initialRegion && (
          <Marker
            coordinate={{
              latitude: initialRegion.latitude,
              longitude: initialRegion.longitude,
            }}
            title="Start/End"
            description="Your starting and ending point"
          />
        )}
        {route.length > 0 && (
          <Polyline
            coordinates={route.map((point) => ({
              latitude: point.lat,
              longitude: point.lng,
            }))}
            strokeWidth={5}
            strokeColor="blue"
            lineDashPattern={[0]}
          />
        )}
      </MapView>
      <KeyboardAvoidingView
        style={styles.bottomContainer}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <TextInput
          style={styles.input}
          placeholder="Duration in minutes"
          keyboardType="numeric"
          value={duration}
          onChangeText={setDuration}
        />
        <Button
          title={isLoading ? "Generating..." : "Generate Route"}
          onPress={generateRoute}
          disabled={isLoading}
        />
      </KeyboardAvoidingView>
      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  bottomContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(255, 255, 255, 0.8)",
    padding: 10,
    flexDirection: "row",
    alignItems: "center",
  },
  input: {
    flex: 1,
    borderColor: "gray",
    borderWidth: 1,
    padding: 10,
    marginRight: 10,
  },
  errorContainer: {
    position: "absolute",
    top: 50,
    left: 20,
    right: 20,
    backgroundColor: "rgba(255, 0, 0, 0.7)",
    padding: 10,
    borderRadius: 5,
  },
  errorText: {
    color: "white",
    textAlign: "center",
  },
});
