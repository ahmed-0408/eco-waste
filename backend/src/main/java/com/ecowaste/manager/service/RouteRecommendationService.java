package com.ecowaste.manager.service;

import com.ecowaste.manager.model.*;
import com.ecowaste.manager.repository.*;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class RouteRecommendationService {

    private final WasteContainerRepository containerRepository;
    private final VehicleRepository vehicleRepository;
    private final EmployeeRepository employeeRepository;
    private final SimulationService simulationService;
    private final MunicipalityService municipalityService;

    public RouteRecommendationService(WasteContainerRepository containerRepository,
            VehicleRepository vehicleRepository,
            EmployeeRepository employeeRepository,
            SimulationService simulationService,
            MunicipalityService municipalityService) {
        this.containerRepository = containerRepository;
        this.vehicleRepository = vehicleRepository;
        this.employeeRepository = employeeRepository;
        this.simulationService = simulationService;
        this.municipalityService = municipalityService;
    }

    /**
     * Generate recommended routes based on urgent containers and available
     * resources (Global)
     */
    public List<Route> generateRecommendations() {
        return generateRecommendations(null);
    }

    /**
     * Generate recommended routes filtered by municipality
     */
    public List<Route> generateRecommendations(String municipalityFilter) {
        // Step 1: Find urgent containers (>80% full)
        List<WasteContainer> urgentContainers = containerRepository.findAll().stream()
                .filter(c -> c.getFillLevel() > 80)
                .filter(c -> municipalityFilter == null
                        || (c.getMunicipality() != null && c.getMunicipality().equalsIgnoreCase(municipalityFilter)))
                .collect(Collectors.toList());

        if (urgentContainers.isEmpty()) {
            return new ArrayList<>();
        }

        // Step 2: Find available resources
        List<Vehicle> availableVehicles = vehicleRepository.findAll().stream()
                .filter(v -> v.getStatus() == VehicleStatus.AVAILABLE)
                .filter(v -> municipalityFilter == null
                        || (v.getMunicipality() != null && v.getMunicipality().equalsIgnoreCase(municipalityFilter)))
                .collect(Collectors.toList());

        List<Employee> availableEmployees = employeeRepository.findAll().stream()
                .filter(e -> "AVAILABLE".equals(e.getStatus()))
                .filter(e -> municipalityFilter == null
                        || (e.getMunicipality() != null && e.getMunicipality().equalsIgnoreCase(municipalityFilter)))
                .collect(Collectors.toList());

        if (availableVehicles.isEmpty() || availableEmployees.size() < 2) {
            return new ArrayList<>(); // Not enough resources
        }

        // Step 3: Group by municipality (if filter is null, this naturally handles
        // multiple munis)
        List<Route> recommendedRoutes = new ArrayList<>();

        Map<String, List<Vehicle>> vehiclesByMuni = availableVehicles.stream()
                .collect(Collectors.groupingBy(Vehicle::getMunicipality));

        for (String municipality : vehiclesByMuni.keySet()) {
            List<Vehicle> muniVehicles = vehiclesByMuni.get(municipality);
            List<Employee> muniEmployees = availableEmployees.stream()
                    .filter(e -> municipality.equals(e.getMunicipality()))
                    .collect(Collectors.toList());

            if (muniEmployees.size() < 2)
                continue; // Skip if not enough employees in this municipality

            // Filter urgent containers for this municipality
            List<WasteContainer> muniContainers = urgentContainers.stream()
                    .filter(c -> municipality.equals(c.getMunicipality()))
                    .collect(Collectors.toList());

            if (muniContainers.isEmpty())
                continue;

            int employeeIndex = 0;
            for (Vehicle vehicle : muniVehicles) {
                if (employeeIndex + 1 >= muniEmployees.size())
                    break;

                // Select containers for this route based on vehicle capacity AND municipality
                List<WasteContainer> routeContainers = selectContainersForRoute(muniContainers, vehicle);

                if (routeContainers.isEmpty()) {
                    continue;
                }

                // Assign 2 employees
                List<String> assignedEmployees = Arrays.asList(
                        muniEmployees.get(employeeIndex).getId(),
                        muniEmployees.get(employeeIndex + 1).getId());
                employeeIndex += 2;

                // Create route
                Route route = createRoute(vehicle, routeContainers, assignedEmployees);
                recommendedRoutes.add(route);

                // Remove used containers from urgent list (actually from local list, but we
                // need to track globally if we were looping differently)
                // Since we filtered muniContainers, we are safe.
                muniContainers.removeAll(routeContainers);
            }
        }

        return recommendedRoutes;
    }

    /**
     * Select containers for a route based on vehicle capacity
     */
    private List<WasteContainer> selectContainersForRoute(List<WasteContainer> urgentContainers, Vehicle vehicle) {
        List<WasteContainer> selected = new ArrayList<>();
        double currentLoad = 0;
        double maxCapacity = vehicle.getCapacity();
        String municipality = vehicle.getMunicipality();

        // Sort by fill level (most urgent first) and filter by municipality
        List<WasteContainer> sorted = urgentContainers.stream()
                .filter(c -> municipality.equals(c.getMunicipality()))
                .sorted((a, b) -> Double.compare(b.getFillLevel(), a.getFillLevel()))
                .collect(Collectors.toList());

        // Select containers while respecting capacity
        for (WasteContainer container : sorted) {
            double containerLoad = container.getCapacity() * (container.getFillLevel() / 100.0);

            // Only add if it fits within capacity
            if (currentLoad + containerLoad <= maxCapacity) {
                selected.add(container);
                currentLoad += containerLoad;
            }

            // Optional: limit to max 8 stops for realism
            if (selected.size() >= 8) {
                break;
            }
        }

        return selected;
    }

    /**
     * Create a route with timing and stop information
     */
    private Route createRoute(Vehicle vehicle, List<WasteContainer> containers, List<String> employeeIds) {
        Route route = new Route();
        route.setId(UUID.randomUUID().toString());
        route.setAssignedVehicleId(vehicle.getId());
        route.setAssignedEmployeeIds(employeeIds);
        route.setStatus("PLANNED");

        String municipality = vehicle.getMunicipality();
        route.setMunicipality(municipality);

        MunicipalitySettings settings = municipalityService.getSettings(municipality);
        double depotLat = settings.getCenterLatitude();
        double depotLon = settings.getCenterLongitude();

        // Set container IDs
        List<String> containerIds = containers.stream()
                .map(WasteContainer::getId)
                .collect(Collectors.toList());
        route.setContainerIds(containerIds);

        // Use Simulated Time
        LocalDateTime currentTime = simulationService.getCurrentTime();

        // Create route stops with distance-based timing
        List<RouteStop> stops = createRouteStops(containers, currentTime, depotLat, depotLon);
        route.setRouteStops(stops);

        // Calculate duration from stop times
        long durationMinutes = 0;
        if (!stops.isEmpty()) {
            LocalDateTime lastStopTime = LocalDateTime.parse(stops.get(stops.size() - 1).getEstimatedArrival());
            durationMinutes = java.time.Duration.between(currentTime, lastStopTime).toMinutes();
            route.setEstimatedDuration(durationMinutes);
        } else {
            route.setEstimatedDuration(0L);
        }

        // Calculate total route distance (depot -> all stops -> depot)
        double totalRouteDistance = 0;
        double prevLat = depotLat;
        double prevLon = depotLon;
        for (RouteStop stop : stops) {
            totalRouteDistance += calculateDistance(prevLat, prevLon, stop.getLatitude(), stop.getLongitude());
            prevLat = stop.getLatitude();
            prevLon = stop.getLongitude();
        }
        // Add return to depot
        if (!stops.isEmpty()) {
            totalRouteDistance += calculateDistance(prevLat, prevLon, depotLat, depotLon);
        }

        // Calculate baseline: individual round trips to each container
        double baselineDistance = 0;
        for (RouteStop stop : stops) {
            double toContainer = calculateDistance(depotLat, depotLon, stop.getLatitude(), stop.getLongitude());
            baselineDistance += toContainer * 2; // Round trip for each container
        }

        // CO2 calculations based on distance
        double avgSpeedKmh = 30.0; // Average city speed
        double routeHours = totalRouteDistance / avgSpeedKmh;
        double co2Emitted = vehicle.getCo2EmissionRate() * routeHours;

        double baselineHours = baselineDistance / avgSpeedKmh;
        double baselineCo2 = vehicle.getCo2EmissionRate() * baselineHours;

        double co2Saved = Math.max(0, baselineCo2 - co2Emitted);

        route.setCo2Emitted(co2Emitted);
        route.setCo2Saved(co2Saved);

        return route;
    }

    /**
     * Create route stops with estimated arrival times using distance-based
     * calculation
     */
    private List<RouteStop> createRouteStops(List<WasteContainer> containers, LocalDateTime startTime, double startLat,
            double startLon) {
        List<RouteStop> stops = new ArrayList<>();

        // Track previous location for distance calc (start at Depot)
        double lastLat = startLat;
        double lastLon = startLon;
        LocalDateTime routeTime = startTime;

        for (int i = 0; i < containers.size(); i++) {
            WasteContainer container = containers.get(i);

            // Calculate time based on distance
            double distanceKm = calculateDistance(lastLat, lastLon, container.getLatitude(), container.getLongitude());
            // Logic: 10 mins per km travel + 10 mins collection time
            int travelTime = (int) Math.round(distanceKm * 10);
            int totalStopDuration = travelTime + 10;

            routeTime = routeTime.plusMinutes(totalStopDuration);

            RouteStop stop = new RouteStop(
                    container.getId(),
                    container.getLatitude(),
                    container.getLongitude(),
                    routeTime.toString());
            stops.add(stop);

            // Update last location
            lastLat = container.getLatitude();
            lastLon = container.getLongitude();
        }

        return stops;
    }

    private double calculateDistance(double lat1, double lon1, double lat2, double lon2) {
        final int R = 6371; // Radius of Earth in km
        double latDistance = Math.toRadians(lat2 - lat1);
        double lonDistance = Math.toRadians(lon2 - lon1);
        double a = Math.sin(latDistance / 2) * Math.sin(latDistance / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                        * Math.sin(lonDistance / 2) * Math.sin(lonDistance / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }
}
