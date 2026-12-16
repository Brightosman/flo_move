type Location = string | google.maps.LatLngLiteral;

// The installed Google Maps declarations predate the Route class.
type Routes = {
  Route: {
    computeRoutes(request: {
      origin: Location;
      destination: Location;
      region: string;
      travelMode: "DRIVING";
      fields: string[];
    }): Promise<{
      routes: { distanceMeters?: number; durationMillis?: number }[];
    }>;
  };
};

export async function drivingRoute(origin: Location, destination: Location) {
  const { Route } = (await google.maps.importLibrary(
    "routes",
  )) as unknown as Routes;
  const { routes } = await Route.computeRoutes({
    origin,
    destination,
    region: "ie",
    travelMode: "DRIVING",
    fields: ["distanceMeters", "durationMillis"],
  });
  const first = routes[0];
  if (!first) return null;
  const metres = first.distanceMeters;
  const duration = first.durationMillis ?? 0;
  if (
    typeof metres !== "number" ||
    !Number.isFinite(metres) ||
    metres < 0 ||
    metres > 10000000 ||
    !Number.isFinite(duration) ||
    duration < 0
  ) {
    throw new Error("Invalid route data");
  }
  return { km: metres / 1000, minutes: duration / 60000 };
}
