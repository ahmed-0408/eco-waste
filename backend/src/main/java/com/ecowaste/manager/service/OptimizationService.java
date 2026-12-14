package com.ecowaste.manager.service;

import com.ecowaste.manager.model.Route;
import com.ecowaste.manager.model.Vehicle;
import com.ecowaste.manager.model.VehicleStatus;
import com.ecowaste.manager.model.WasteContainer;
import com.ecowaste.manager.repository.RouteRepository;
import com.ecowaste.manager.repository.VehicleRepository;
import com.ecowaste.manager.repository.WasteContainerRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class OptimizationService {

    private final WasteContainerRepository containerRepository;
    private final VehicleRepository vehicleRepository;
    private final RouteRepository routeRepository;
    private final SimulationService simulationService;
    private final com.ecowaste.manager.repository.EmployeeRepository employeeRepository;
    private final MunicipalityService municipalityService;

    public OptimizationService(WasteContainerRepository containerRepository, VehicleRepository vehicleRepository,
            RouteRepository routeRepository, SimulationService simulationService,
            com.ecowaste.manager.repository.EmployeeRepository employeeRepository,
            MunicipalityService municipalityService) {
        this.containerRepository = containerRepository;
        this.vehicleRepository = vehicleRepository;
        this.routeRepository = routeRepository;
        this.simulationService = simulationService;
        this.employeeRepository = employeeRepository;
        this.municipalityService = municipalityService;
    }

    public Route createOptimizedRoute(String vehicleId) {
        Vehicle vehicle = vehicleRepository.findById(vehicleId)
                .orElseThrow(() -> new RuntimeException("Vehicle not found"));

        if (vehicle.getStatus() != VehicleStatus.AVAILABLE) {
            throw new RuntimeException("Vehicle is not available");
        }

        // 1. Get candidates in same municipality
        String municipality = vehicle.getMunicipality();
        List<WasteContainer> candidates = containerRepository.findAll().stream()
                .filter(c -> municipality.equals(c.getMunicipality()))
                .filter(c -> c.getFillLevel() > 50)
                .sorted((c1, c2) -> Double.compare(c2.getFillLevel(), c1.getFillLevel())) // Prioritize fullest
                .collect(Collectors.toList());

        if (candidates.isEmpty()) {
            return null;
        }

        // 2. Greedy Fill
        List<String> selectedContainerIds = new java.util.ArrayList<>();
        List<com.ecowaste.manager.model.RouteStop> stops = new java.util.ArrayList<>();
        double currentLoad = 0;
        double maxCapacity = vehicle.getCapacity();
        // Use Simulated Time
        java.time.LocalDateTime currentTime = simulationService.getCurrentTime();

        // Get depot location
        var settings = municipalityService.getSettings(municipality);
        double depotLat = settings.getCenterLatitude();
        double depotLon = settings.getCenterLongitude();

        // Track previous location for distance calc (start at Depot)
        double lastLat = depotLat;
        double lastLon = depotLon;
        java.time.LocalDateTime routeTime = currentTime;

        System.out.println("DEBUG: Starting createOptimizedRoute at " + currentTime);

        for (WasteContainer c : candidates) {
            double weight = c.getCapacity() * (c.getFillLevel() / 100.0);
            if (currentLoad + weight <= maxCapacity) {
                currentLoad += weight;
                selectedContainerIds.add(c.getId());

                // Create Stop
                com.ecowaste.manager.model.RouteStop stop = new com.ecowaste.manager.model.RouteStop();
                stop.setContainerId(c.getId());
                stop.setLatitude(c.getLatitude());
                stop.setLongitude(c.getLongitude());
                stop.setCompleted(false);

                // Calculate time based on distance
                double distanceKm = calculateDistance(lastLat, lastLon, c.getLatitude(), c.getLongitude());
                // Logic: 2 mins per km travel (30 km/h city speed) + 5 mins collection time
                int travelTime = (int) Math.round(distanceKm * 2);
                int totalStopDuration = travelTime + 5;

                routeTime = routeTime.plusMinutes(totalStopDuration);
                stop.setEstimatedArrival(routeTime.toString());

                System.out.println("DEBUG: Stop " + c.getId() + " | Dist: " + distanceKm + "km | Travel: " + travelTime
                        + "m | Arrival: " + stop.getEstimatedArrival());

                stops.add(stop);

                // Update last location
                lastLat = c.getLatitude();
                lastLon = c.getLongitude();
            }
        }

        if (selectedContainerIds.isEmpty()) {
            return null;
        }

        Route route = new Route();
        route.setId(UUID.randomUUID().toString());
        route.setAssignedVehicleId(vehicleId);
        route.setContainerIds(selectedContainerIds);
        route.setRouteStops(stops);
        route.setStatus("PLANNED");
        route.setMunicipality(municipality);

        // Calculate estimated stats
        long durationMinutes = java.time.Duration.between(currentTime, routeTime).toMinutes();
        route.setEstimatedDuration((int) durationMinutes);

        // Calculate total route distance (depot -> all stops -> depot)
        double totalRouteDistance = 0;
        double prevLat = depotLat;
        double prevLon = depotLon;
        for (com.ecowaste.manager.model.RouteStop stop : stops) {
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
        for (com.ecowaste.manager.model.RouteStop stop : stops) {
            double toContainer = calculateDistance(depotLat, depotLon, stop.getLatitude(), stop.getLongitude());
            baselineDistance += toContainer * 2; // Round trip for each container
        }

        // CO2 calculations
        double avgSpeedKmh = 30.0;
        double routeHours = totalRouteDistance / avgSpeedKmh;
        double co2Emitted = vehicle.getCo2EmissionRate() * routeHours;

        double baselineHours = baselineDistance / avgSpeedKmh;
        double baselineCo2 = vehicle.getCo2EmissionRate() * baselineHours;

        double co2Saved = Math.max(0, baselineCo2 - co2Emitted);

        route.setCo2Emitted(co2Emitted);
        route.setCo2Saved(co2Saved);

        routeRepository.save(route);

        // Auto-activate route and lock vehicle
        route.setStatus("ACTIVE");
        route.setStartTime(currentTime.toString());
        routeRepository.save(route);

        vehicle.setStatus(VehicleStatus.ON_ROUTE);
        vehicleRepository.save(vehicle);

        return route;
    }

    public Route createManualRoute(String vehicleId, List<String> containerIds, List<String> employeeIds,
            String scheduledStartTime) {
        Vehicle vehicle = vehicleRepository.findById(vehicleId)
                .orElseThrow(() -> new RuntimeException("Vehicle not found"));

        if (vehicle.getStatus() != VehicleStatus.AVAILABLE) {
            throw new RuntimeException("Vehicle is not available");
        }

        if (employeeIds.size() != 2) {
            throw new RuntimeException("Exactly 2 employees are required for a route");
        }

        // Calculate total waste volume
        List<WasteContainer> containers = containerRepository.findAll().stream()
                .filter(c -> containerIds.contains(c.getId()))
                .collect(Collectors.toList());

        double totalVolume = containers.stream()
                .mapToDouble(c -> 300.0 * (c.getFillLevel() / 100.0))
                .sum();

        if (totalVolume > vehicle.getCapacity()) {
            throw new RuntimeException("Total waste volume exceeds vehicle capacity");
        }

        Route route = new Route();
        route.setId(UUID.randomUUID().toString());
        route.setAssignedVehicleId(vehicleId);
        route.setContainerIds(containerIds);
        route.setAssignedEmployeeIds(employeeIds);

        // Get municipality from vehicle
        String municipality = vehicle.getMunicipality();
        route.setMunicipality(municipality);

        // Use Simulated Time
        boolean isScheduled = scheduledStartTime != null && !scheduledStartTime.isEmpty();
        java.time.LocalDateTime actualStartTime;

        if (isScheduled) {
            actualStartTime = java.time.LocalDateTime.parse(scheduledStartTime);
            route.setStatus("SCHEDULED");
            route.setScheduledStartTime(scheduledStartTime);
        } else {
            actualStartTime = simulationService.getCurrentTime();
            route.setStatus("ACTIVE");
            route.setStartTime(actualStartTime.toString());
        }

        // Get depot location
        var settings = municipalityService.getSettings(municipality);
        double depotLat = settings.getCenterLatitude();
        double depotLon = settings.getCenterLongitude();

        // Create RouteStops for simulation
        List<com.ecowaste.manager.model.RouteStop> stops = new java.util.ArrayList<>();

        // Track previous location
        double lastLat = depotLat;
        double lastLon = depotLon;
        java.time.LocalDateTime routeTime = actualStartTime;

        for (WasteContainer c : containers) {
            com.ecowaste.manager.model.RouteStop stop = new com.ecowaste.manager.model.RouteStop();
            stop.setContainerId(c.getId());
            stop.setLatitude(c.getLatitude());
            stop.setLongitude(c.getLongitude());
            stop.setCompleted(false);

            double distanceKm = calculateDistance(lastLat, lastLon, c.getLatitude(), c.getLongitude());
            int travelTime = (int) Math.round(distanceKm * 2);
            int totalStopDuration = travelTime + 5;

            routeTime = routeTime.plusMinutes(totalStopDuration);
            stop.setEstimatedArrival(routeTime.toString());

            stops.add(stop);

            lastLat = c.getLatitude();
            lastLon = c.getLongitude();
        }
        route.setRouteStops(stops);

        long durationMinutes = java.time.Duration.between(actualStartTime, routeTime).toMinutes();
        route.setEstimatedDuration((int) durationMinutes);

        // Calculate total route distance
        double totalRouteDistance = 0;
        double prevLat = depotLat;
        double prevLon = depotLon;
        for (com.ecowaste.manager.model.RouteStop stop : stops) {
            totalRouteDistance += calculateDistance(prevLat, prevLon, stop.getLatitude(), stop.getLongitude());
            prevLat = stop.getLatitude();
            prevLon = stop.getLongitude();
        }
        if (!stops.isEmpty()) {
            totalRouteDistance += calculateDistance(prevLat, prevLon, depotLat, depotLon);
        }

        // Calculate baseline
        double baselineDistance = 0;
        for (com.ecowaste.manager.model.RouteStop stop : stops) {
            double toContainer = calculateDistance(depotLat, depotLon, stop.getLatitude(), stop.getLongitude());
            baselineDistance += toContainer * 2;
        }

        // CO2 calculations
        double avgSpeedKmh = 30.0;
        double routeHours = totalRouteDistance / avgSpeedKmh;
        double co2Emitted = vehicle.getCo2EmissionRate() * routeHours;

        double baselineHours = baselineDistance / avgSpeedKmh;
        double baselineCo2 = vehicle.getCo2EmissionRate() * baselineHours;

        double co2Saved = Math.max(0, baselineCo2 - co2Emitted);

        route.setCo2Emitted(co2Emitted);
        route.setCo2Saved(co2Saved);

        routeRepository.save(route);

        if (!isScheduled) {
            vehicle.setStatus(VehicleStatus.ON_ROUTE);
            vehicleRepository.save(vehicle);

            for (String empId : employeeIds) {
                employeeRepository.findById(empId).ifPresent(e -> {
                    e.setStatus("BUSY");
                    employeeRepository.save(e);
                });
            }
        }

        return route;
    }

    public void resetSimulation() {
        routeRepository.deleteAll();
        List<Vehicle> vehicles = vehicleRepository.findAll();
        vehicles.forEach(v -> v.setStatus(VehicleStatus.AVAILABLE));
        vehicleRepository.saveAll(vehicles);
    }

    private double calculateDistance(double lat1, double lon1, double lat2, double lon2) {
        final int R = 6371;
        double latDistance = Math.toRadians(lat2 - lat1);
        double lonDistance = Math.toRadians(lon2 - lon1);
        double a = Math.sin(latDistance / 2) * Math.sin(latDistance / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                        * Math.sin(lonDistance / 2) * Math.sin(lonDistance / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }
}
