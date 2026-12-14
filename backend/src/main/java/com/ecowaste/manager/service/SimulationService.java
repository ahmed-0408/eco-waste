package com.ecowaste.manager.service;

import com.ecowaste.manager.model.Route;
import com.ecowaste.manager.model.VehicleStatus;
import com.ecowaste.manager.model.WasteContainer;
import com.ecowaste.manager.repository.RouteRepository;
import com.ecowaste.manager.repository.VehicleRepository;
import com.ecowaste.manager.repository.WasteContainerRepository;
import com.ecowaste.manager.repository.EmployeeRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class SimulationService {

    private LocalDateTime currentSimulatedTime;
    private boolean isRunning;
    private double speedMultiplier = 1.0;

    private final RouteRepository routeRepository;
    private final WasteContainerRepository containerRepository;
    private final VehicleRepository vehicleRepository;
    private final EmployeeRepository employeeRepository;

    private final com.ecowaste.manager.config.DataInitializer dataInitializer;

    @Autowired
    public SimulationService(RouteRepository routeRepository,
            WasteContainerRepository containerRepository,
            VehicleRepository vehicleRepository,
            EmployeeRepository employeeRepository,
            com.ecowaste.manager.config.DataInitializer dataInitializer) {
        this.routeRepository = routeRepository;
        this.containerRepository = containerRepository;
        this.vehicleRepository = vehicleRepository;
        this.employeeRepository = employeeRepository;
        this.dataInitializer = dataInitializer;
        // Initialize to today at 7:00 AM (start of work day)
        this.currentSimulatedTime = LocalDateTime.now()
                .withHour(7)
                .withMinute(0)
                .withSecond(0)
                .withNano(0);
        this.isRunning = false;
    }

    public void start() {
        this.isRunning = true;
    }

    public void stop() {
        this.isRunning = false;
    }

    public void reset() {
        // Reset to today at 7:00 AM
        this.currentSimulatedTime = LocalDateTime.now()
                .withHour(7)
                .withMinute(0)
                .withSecond(0)
                .withNano(0);
        this.isRunning = false;
    }

    public void resetData() {
        try {
            dataInitializer.resetToInitialState();
            // Reset to today at 7:00 AM
            this.currentSimulatedTime = LocalDateTime.now()
                    .withHour(7)
                    .withMinute(0)
                    .withSecond(0)
                    .withNano(0);
            this.isRunning = false;
        } catch (Exception e) {
            throw new RuntimeException("Failed to reset data", e);
        }
    }

    public void setSpeed(double speed) {
        this.speedMultiplier = speed;
        System.out.println("Simulation speed set to: " + speed + "x");
    }

    public double getSpeed() {
        return this.speedMultiplier;
    }

    public LocalDateTime getCurrentTime() {
        return currentSimulatedTime;
    }

    public boolean isRunning() {
        return isRunning;
    }

    // Called periodically by a scheduler or frontend polling trigger
    public void tick() {
        if (!isRunning)
            return;

        // Advance time: 1 real second = speedMultiplier simulated minutes
        // This means at 1x speed, 1 real second = 1 simulated minute
        // At 60x speed, 1 real second = 60 simulated minutes = 1 simulated hour
        currentSimulatedTime = currentSimulatedTime.plusMinutes((long) speedMultiplier);

        System.out.println("Simulation tick - Time: " + currentSimulatedTime + " (Speed: " + speedMultiplier + "x)");

        updateContainers();
        updateRoutes();
    }

    private void updateContainers() {
        // Increase fill level based on fillRate
        // Each tick represents 'speedMultiplier' minutes
        List<WasteContainer> containers = containerRepository.findAll();
        for (WasteContainer container : containers) {
            // Calculate increase: fillRate (L/hr) * (speedMultiplier / 60.0) -> Liters
            // added
            // Then convert to percentage of capacity
            double litersAdded = container.getFillRate() * (speedMultiplier / 60.0);
            double increase = (litersAdded / container.getCapacity()) * 100.0;
            if (increase > 0 && container.getFillLevel() < 100) {
                double newLevel = Math.min(100.0, container.getFillLevel() + increase);
                if (newLevel != container.getFillLevel()) {
                    container.setFillLevel(newLevel);
                    containerRepository.save(container);
                }
            }
        }
    }

    private void updateRoutes() {
        List<Route> routes = routeRepository.findAll();
        for (Route route : routes) {
            // Handle SCHEDULED routes - activate when time comes
            if ("SCHEDULED".equals(route.getStatus())) {
                if (route.getScheduledStartTime() != null) {
                    LocalDateTime scheduledTime = LocalDateTime.parse(route.getScheduledStartTime());
                    if (currentSimulatedTime.isAfter(scheduledTime) || currentSimulatedTime.isEqual(scheduledTime)) {
                        // Time to activate this route
                        activateScheduledRoute(route);
                    }
                }
            }
            // Handle ACTIVE routes
            else if ("ACTIVE".equals(route.getStatus())) {
                LocalDateTime start = LocalDateTime.parse(route.getStartTime());
                long elapsedMinutes = java.time.Duration.between(start, currentSimulatedTime).toMinutes();

                // Use RouteStops if available, otherwise fall back to old logic
                if (route.getRouteStops() != null && !route.getRouteStops().isEmpty()) {
                    processRouteStops(route, elapsedMinutes);
                } else {
                    // Fallback: Sequential emptying based on time distribution
                    sequentialEmptying(route, elapsedMinutes);
                }

                // Check if route is complete
                if (currentSimulatedTime.isAfter(start.plusMinutes(route.getEstimatedDuration()))) {
                    completeRoute(route);
                }
            }
        }
    }

    private void activateScheduledRoute(Route route) {
        // Check if vehicle is still available
        vehicleRepository.findById(route.getAssignedVehicleId()).ifPresent(vehicle -> {
            if (vehicle.getStatus() == VehicleStatus.AVAILABLE) {
                // Activate the route
                route.setStatus("ACTIVE");
                route.setStartTime(currentSimulatedTime.toString());

                // Recalculate route stops with actual start time
                if (route.getRouteStops() != null) {
                    LocalDateTime routeTime = currentSimulatedTime;
                    for (var stop : route.getRouteStops()) {
                        // Add time for each stop (simple: 10 mins per stop)
                        routeTime = routeTime.plusMinutes(10);
                        stop.setEstimatedArrival(routeTime.toString());
                    }
                }

                routeRepository.save(route);

                // Lock vehicle
                vehicle.setStatus(VehicleStatus.ON_ROUTE);
                vehicleRepository.save(vehicle);

                // Lock employees
                if (route.getAssignedEmployeeIds() != null) {
                    for (String empId : route.getAssignedEmployeeIds()) {
                        employeeRepository.findById(empId).ifPresent(e -> {
                            e.setStatus("BUSY");
                            employeeRepository.save(e);
                        });
                    }
                }

                System.out.println("Activated scheduled route: " + route.getId() + " at " + currentSimulatedTime);
            } else {
                // Vehicle no longer available - mark route as failed/cancelled
                route.setStatus("CANCELLED");
                routeRepository.save(route);
                System.out.println("Cancelled scheduled route: " + route.getId() + " - vehicle not available");
            }
        });
    }

    private void processRouteStops(Route route, long elapsedMinutes) {
        if (route.getRouteStops() == null || route.getRouteStops().isEmpty()) {
            return; // No route stops to process
        }

        var stops = route.getRouteStops();
        int currentStopIndex = route.getCurrentStopIndex();
        boolean routeUpdated = false;

        // Process all stops to mark completed ones based on current simulation time
        for (int i = 0; i < stops.size(); i++) {
            var stop = stops.get(i);

            // Skip already completed stops
            if (stop.isCompleted()) {
                continue;
            }

            LocalDateTime estimatedArrival = LocalDateTime.parse(stop.getEstimatedArrival());

            // If current time has passed the estimated arrival, complete this stop
            if (currentSimulatedTime.isAfter(estimatedArrival) || currentSimulatedTime.isEqual(estimatedArrival)) {
                // Empty the container at this stop
                containerRepository.findById(stop.getContainerId()).ifPresent(c -> {
                    if (c.getFillLevel() > 0) {
                        c.setFillLevel(0);
                        c.setLastCollection(currentSimulatedTime.toString());
                        containerRepository.save(c);
                    }
                });

                // Mark stop as completed
                stop.setCompleted(true);
                stop.setActualArrival(currentSimulatedTime.toString());

                // Update currentStopIndex to the next incomplete stop
                if (i >= currentStopIndex) {
                    route.setCurrentStopIndex(i + 1);
                }

                routeUpdated = true;
            }
        }

        // Save route if any stops were completed
        if (routeUpdated) {
            routeRepository.save(route);
        }
    }

    private void sequentialEmptying(Route route, long elapsedMinutes) {
        List<String> containerIds = route.getContainerIds();
        if (!containerIds.isEmpty()) {
            double timePerStop = (double) route.getEstimatedDuration() / containerIds.size();

            for (int i = 0; i < containerIds.size(); i++) {
                double stopTime = (i + 1) * timePerStop;
                if (elapsedMinutes >= stopTime) {
                    String containerId = containerIds.get(i);
                    containerRepository.findById(containerId).ifPresent(c -> {
                        if (c.getFillLevel() > 0) {
                            c.setFillLevel(0);
                            containerRepository.save(c);
                        }
                    });
                }
            }
        }
    }

    private void completeRoute(Route route) {
        route.setStatus("COMPLETED");
        route.setCompletedTime(currentSimulatedTime.toString());
        routeRepository.save(route);

        // Containers are already emptied sequentially, but ensure all are 0 just in
        // case
        for (String containerId : route.getContainerIds()) {
            containerRepository.findById(containerId).ifPresent(c -> {
                c.setFillLevel(0);
                containerRepository.save(c);
            });
        }

        // Free Vehicle
        vehicleRepository.findById(route.getAssignedVehicleId()).ifPresent(v -> {
            v.setStatus(VehicleStatus.AVAILABLE);
            vehicleRepository.save(v);
        });

        // Free Employees
        if (route.getAssignedEmployeeIds() != null) {
            for (String empId : route.getAssignedEmployeeIds()) {
                employeeRepository.findById(empId).ifPresent(e -> {
                    e.setStatus("AVAILABLE");
                    employeeRepository.save(e);
                });
            }
        }
    }

    public void startRoute(String routeId) {
        routeRepository.findById(routeId).ifPresent(route -> {
            route.setStatus("ACTIVE");
            route.setStartTime(currentSimulatedTime.toString());
            routeRepository.save(route);

            // Lock Vehicle
            vehicleRepository.findById(route.getAssignedVehicleId()).ifPresent(v -> {
                v.setStatus(VehicleStatus.ON_ROUTE);
                vehicleRepository.save(v);
            });

            // Lock Employees
            if (route.getAssignedEmployeeIds() != null) {
                for (String empId : route.getAssignedEmployeeIds()) {
                    employeeRepository.findById(empId).ifPresent(e -> {
                        e.setStatus("BUSY");
                        employeeRepository.save(e);
                    });
                }
            }
        });
    }
}
