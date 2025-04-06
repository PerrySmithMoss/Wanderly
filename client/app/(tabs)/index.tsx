import React, { useEffect, useState, useRef } from "react";
import {
  View,
  TextInput,
  Button,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Text,
  TouchableOpacity,
  SafeAreaView,
} from "react-native";
import MapView, { Marker, Polyline, Region } from "react-native-maps";
import * as Location from "expo-location";
import { FontAwesome5 } from "@expo/vector-icons";
import haversine from "haversine";

import type { LatLng } from "../types";
import { NavigationInstruction } from "../types/navigation";

const getUsersCurrentLocation = async () => {
  return await Location.getCurrentPositionAsync({});
};

export default function HomeScreen() {
  const [duration, setDuration] = useState<string>("");
  const [region, setRegion] = useState<Region | undefined>(undefined);
  const [initialRegion, setInitialRegion] = useState<Region | undefined>(
    undefined
  );
  const [route, setRoute] = useState<LatLng[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Navigation state
  const [isNavigating, setIsNavigating] = useState<boolean>(false);
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [instructions, setInstructions] = useState<NavigationInstruction[]>([]);
  const [remainingDistance, setRemainingDistance] = useState<number>(0);
  const [remainingTime, setRemainingTime] = useState<number>(0);
  const [userLocation, setUserLocation] = useState<LatLng | null>(null);

  const mapRef = useRef<MapView>(null);

  // TODO: Sound reference
  // const soundRef = useRef<Audio.Sound | null>(null);

  const generateRoute = async () => {
    if (!duration || isNaN(Number(duration))) {
      Alert.alert("Error", "Please enter a valid duration in minutes");
      return;
    }

    setIsLoading(true);
    setError(null);
    setInstructions([]);
    setIsNavigating(false);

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
      setUserLocation({ lat: latitude, lng: longitude });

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

        // Request navigation instructions from the server
        await fetchNavigationInstructions(json.route);

        // Set remaining distance and time
        calculateRemainingStats(json.route, 0, {
          lat: latitude,
          lng: longitude,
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

  const fetchNavigationInstructions = async (routePoints: LatLng[]) => {
    try {
      // Ideally, we would send a request to get detailed instructions
      // For now, let's simulate instructions based on route points
      const simulatedInstructions = generateSimulatedInstructions(routePoints);
      setInstructions(simulatedInstructions);
    } catch (error) {
      console.error("Error fetching navigation instructions:", error);
    }
  };

  const generateSimulatedInstructions = (
    routePoints: LatLng[]
  ): NavigationInstruction[] => {
    if (routePoints.length < 2) return [];

    const instructions: NavigationInstruction[] = [];

    // initial
    instructions.push({
      text: "Start your journey",
      distance: 0,
      maneuver: "start",
    });

    // Generate instructions at key points along the route
    const stepSize = Math.max(1, Math.floor(routePoints.length / 10)); // Generate about 10 instructions

    for (let i = stepSize; i < routePoints.length - stepSize; i += stepSize) {
      const prevPoint = routePoints[i - stepSize];
      const currentPoint = routePoints[i];
      const nextPoint =
        routePoints[Math.min(i + stepSize, routePoints.length - 1)];

      // Calculate the bearing between points to determine direction
      const bearingBefore = calculateBearing(prevPoint, currentPoint);
      const bearingAfter = calculateBearing(currentPoint, nextPoint);

      // Calculate the angle difference to determine if it's a turn
      const angleDiff = (bearingAfter - bearingBefore + 360) % 360;

      let maneuver = "straight";
      let text = "Continue straight ahead";

      if (angleDiff > 30 && angleDiff < 150) {
        maneuver = "right";
        text = "Turn right";
      } else if (angleDiff > 210 && angleDiff < 330) {
        maneuver = "left";
        text = "Turn left";
      } else if (angleDiff >= 150 && angleDiff <= 210) {
        maneuver = "uturn";
        text = "Make a U-turn";
      }

      // Calculate distance from previous point
      const distance = calculateDistance(prevPoint, currentPoint);

      instructions.push({
        text,
        distance,
        maneuver,
      });
    }

    // end
    instructions.push({
      text: "You have reached your destination",
      distance: 0,
      maneuver: "arrive",
    });

    return instructions;
  };

  const calculateBearing = (start: LatLng, end: LatLng): number => {
    const startLat = (start.lat * Math.PI) / 180;
    const startLng = (start.lng * Math.PI) / 180;
    const endLat = (end.lat * Math.PI) / 180;
    const endLng = (end.lng * Math.PI) / 180;

    const y = Math.sin(endLng - startLng) * Math.cos(endLat);
    const x =
      Math.cos(startLat) * Math.sin(endLat) -
      Math.sin(startLat) * Math.cos(endLat) * Math.cos(endLng - startLng);

    let bearing = (Math.atan2(y, x) * 180) / Math.PI;
    bearing = (bearing + 360) % 360;

    return bearing;
  };

  const calculateDistance = (point1: LatLng, point2: LatLng): number => {
    return haversine(
      { latitude: point1.lat, longitude: point1.lng },
      { latitude: point2.lat, longitude: point2.lng },
      { unit: "meter" }
    );
  };

  const calculateDistanceToNextInstruction = (): number => {
    if (
      !userLocation ||
      currentStep >= instructions.length ||
      currentStep < 0
    ) {
      return 0;
    }

    // Find the route point corresponding to the current instruction
    const pointIndex = Math.min(
      currentStep * Math.floor(route.length / instructions.length),
      route.length - 1
    );
    const nextPoint = route[pointIndex];

    return calculateDistance(userLocation, nextPoint);
  };

  const calculateRemainingStats = (
    routePoints: LatLng[],
    _currentIndex: number,
    currentLocation: LatLng
  ) => {
    let distance = 0;
    let startIndex = 0;

    let closestPointIndex = 0;
    let minDistance = Number.MAX_VALUE;

    // Find the closest point on the route to the current location
    routePoints.forEach((point, index) => {
      const dist = calculateDistance(currentLocation, point);
      if (dist < minDistance) {
        minDistance = dist;
        closestPointIndex = index;
      }
    });

    startIndex = closestPointIndex;

    // Calculate the remaining distance
    for (let i = startIndex; i < routePoints.length - 1; i++) {
      distance += calculateDistance(routePoints[i], routePoints[i + 1]);
    }

    setRemainingDistance(distance);

    // Estimate remaining time (using average walking speed of 5 km/h)
    const avgSpeedMetersPerSecond = 1.4; // 5 km/h in m/s
    const estimatedTimeSeconds = distance / avgSpeedMetersPerSecond;
    setRemainingTime(Math.round(estimatedTimeSeconds / 60)); // minutes
  };

  const startNavigation = () => {
    if (route.length === 0) {
      Alert.alert("No Route", "Please generate a route first");
      return;
    }

    setIsNavigating(true);
    setCurrentStep(0);

    // Center map on user location with appropriate zoom
    if (userLocation) {
      mapRef.current?.animateToRegion({
        latitude: userLocation.lat,
        longitude: userLocation.lng,
        latitudeDelta: 0.005,
        longitudeDelta: 0.005,
      });
    }

    // Announce first instruction
    // speakInstruction(instructions[0]);
  };

  const stopNavigation = () => {
    setIsNavigating(false);
    // TODO: Stop any ongoing speech
    // if (soundRef.current) {
    //   soundRef.current.unloadAsync().catch((err) => {
    //   console.warn("Error unloading sound:", err);
    // });
    // }
  };

  // TODO: For use later down the line when we get fancy with it
  // const speakInstruction = async (instruction: NavigationInstruction) => {
  //   // In a real app, you would use text-to-speech:
  //   // Speech.speak(instruction.text);

  //   // Instead, for this example we'll just play a notification sound
  //   try {
  //     if (soundRef.current) {
  //       await soundRef.current.unloadAsync();
  //     }

  //     const { sound } = await Audio.Sound.createAsync(
  //       require("../assets/sounds/notification.mp3")
  //     );

  //     soundRef.current = sound;
  //     await sound.playAsync();
  //   } catch (error) {
  //     console.error("Error playing sound:", error);
  //   }
  // };

  const getManeuverIcon = (maneuver?: string) => {
    switch (maneuver) {
      case "start":
        return "play";
      case "straight":
        return "arrow-up";
      case "left":
        return "arrow-left";
      case "right":
        return "arrow-right";
      case "uturn":
        return "undo";
      case "arrive":
        return "flag-checkered";
      default:
        return "arrow-up";
    }
  };

  const handleRegionChange = (newRegion: Region) => {
    // Only update region state if user is not navigating
    if (!isNavigating) {
      setRegion(newRegion);
    }
  };

  useEffect(() => {
    let locationWatcher: Location.LocationSubscription | null = null;

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Permission Denied",
          "Location permission is required to use this feature."
        );
        return;
      }

      locationWatcher = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 1000,
          distanceInterval: 2,
        },
        (location) => {
          const { latitude, longitude } = location.coords;

          setUserLocation({ lat: latitude, lng: longitude });

          if (isNavigating && mapRef.current) {
            mapRef.current.animateToRegion(
              {
                latitude,
                longitude,
                latitudeDelta: 0.003,
                longitudeDelta: 0.003,
              },
              500
            );
          }

          if (!initialRegion) {
            const newRegion = {
              latitude,
              longitude,
              latitudeDelta: 0.01,
              longitudeDelta: 0.01,
            };

            setRegion(newRegion);
            setInitialRegion(newRegion);
          }
        }
      );
    })();

    return () => {
      if (locationWatcher) locationWatcher.remove();
    };
  }, []);

  useEffect(() => {
    if (!isNavigating) return;

    const interval = setInterval(() => {
      if (!userLocation || route.length === 0 || instructions.length === 0)
        return;

      const distanceToNextInstruction = calculateDistanceToNextInstruction();

      if (
        distanceToNextInstruction < 15 &&
        currentStep < instructions.length - 1
      ) {
        setCurrentStep((prev) => prev + 1);
      }

      calculateRemainingStats(route, currentStep, userLocation);

      if (
        currentStep === instructions.length - 1 &&
        distanceToNextInstruction < 10
      ) {
        Alert.alert("Destination Reached", "You have completed your route!");
        stopNavigation();
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [isNavigating, userLocation, currentStep, route.length]);

  return (
    <SafeAreaView style={styles.container}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFillObject}
        region={region}
        onRegionChangeComplete={handleRegionChange}
        showsUserLocation={true}
        followsUserLocation={isNavigating}
        showsMyLocationButton={true}
        showsCompass={true}
        rotateEnabled={true}
      >
        {initialRegion && (
          <Marker
            coordinate={{
              latitude: initialRegion.latitude,
              longitude: initialRegion.longitude,
            }}
            title="Start/End"
            description="Your starting and ending point"
            pinColor="green"
          />
        )}
        {route.length > 0 && (
          <Polyline
            coordinates={route.map((point) => ({
              latitude: point.lat,
              longitude: point.lng,
            }))}
            strokeWidth={5}
            strokeColor="#3B82F6"
            lineCap="round"
            lineJoin="round"
          />
        )}

        {/* Add markers for key navigation points */}
        {isNavigating &&
          instructions.length > 0 &&
          instructions.map((instruction, index) => {
            if (
              index === 0 ||
              index === instructions.length - 1 ||
              instruction.maneuver === "left" ||
              instruction.maneuver === "right" ||
              instruction.maneuver === "uturn"
            ) {
              // Calculate the point position
              const pointIndex = Math.min(
                index * Math.floor(route.length / instructions.length),
                route.length - 1
              );
              const point = route[pointIndex];

              return (
                <Marker
                  key={`instruction-${index}`}
                  coordinate={{
                    latitude: point.lat,
                    longitude: point.lng,
                  }}
                  title={instruction.text}
                  description={`${instruction.distance.toFixed(0)}m`}
                  pinColor={index === currentStep ? "#FF9500" : "#A3A3A3"}
                  opacity={index < currentStep ? 0.5 : 1}
                />
              );
            }
            return null;
          })}
      </MapView>

      {isNavigating ? (
        <>
          <View style={styles.navigationHeader}>
            <View style={styles.navigationStats}>
              <Text style={styles.statsText}>
                {remainingDistance.toFixed(0)}m
              </Text>
              <Text style={styles.statsLabel}>Remaining</Text>
            </View>
            <View style={styles.navigationStats}>
              <Text style={styles.statsText}>{remainingTime} min</Text>
              <Text style={styles.statsLabel}>ETA</Text>
            </View>
            <TouchableOpacity
              style={styles.stopButton}
              onPress={stopNavigation}
            >
              <FontAwesome5 name="stop-circle" size={24} color="white" />
            </TouchableOpacity>
          </View>

          {/* Current instruction card */}
          {instructions.length > 0 && currentStep < instructions.length && (
            <View style={styles.instructionCard}>
              <FontAwesome5
                name={getManeuverIcon(instructions[currentStep].maneuver)}
                size={32}
                color="#3B82F6"
                style={styles.instructionIcon}
              />
              <View style={styles.instructionText}>
                <Text style={styles.instructionPrimary}>
                  {instructions[currentStep].text}
                </Text>
                {currentStep < instructions.length - 1 && (
                  <Text style={styles.instructionSecondary}>
                    In {calculateDistanceToNextInstruction().toFixed(0)}m
                  </Text>
                )}
              </View>
            </View>
          )}
        </>
      ) : (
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

          {route.length > 0 && (
            <TouchableOpacity
              style={styles.startButton}
              onPress={startNavigation}
            >
              <Text style={styles.startButtonText}>Start Navigation</Text>
            </TouchableOpacity>
          )}
        </KeyboardAvoidingView>
      )}

      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}
    </SafeAreaView>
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
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    padding: 15,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  input: {
    borderColor: "#D1D5DB",
    backgroundColor: "white",
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 10,
  },
  errorContainer: {
    position: "absolute",
    top: 50,
    left: 20,
    right: 20,
    backgroundColor: "rgba(239, 68, 68, 0.9)",
    padding: 12,
    borderRadius: 8,
  },
  errorText: {
    color: "white",
    textAlign: "center",
    fontWeight: "500",
  },
  startButton: {
    backgroundColor: "#3B82F6",
    padding: 14,
    borderRadius: 8,
    marginTop: 10,
    alignItems: "center",
  },
  startButtonText: {
    color: "white",
    fontWeight: "600",
    fontSize: 16,
  },
  navigationHeader: {
    position: "absolute",
    top: 50,
    left: 20,
    right: 20,
    backgroundColor: "#3B82F6",
    flexDirection: "row",
    borderRadius: 12,
    padding: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  navigationStats: {
    flex: 1,
    alignItems: "center",
  },
  statsText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 18,
  },
  statsLabel: {
    color: "rgba(255, 255, 255, 0.8)",
    fontSize: 12,
  },
  stopButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0, 0, 0, 0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  instructionCard: {
    position: "absolute",
    bottom: 30,
    left: 20,
    right: 20,
    backgroundColor: "white",
    borderRadius: 12,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  instructionIcon: {
    marginRight: 16,
    width: 40,
    textAlign: "center",
  },
  instructionText: {
    flex: 1,
  },
  instructionPrimary: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 4,
  },
  instructionSecondary: {
    fontSize: 14,
    color: "#6B7280",
  },
});
