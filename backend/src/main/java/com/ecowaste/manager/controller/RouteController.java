package com.ecowaste.manager.controller;

import com.ecowaste.manager.model.Route;
import com.ecowaste.manager.repository.RouteRepository;
import com.ecowaste.manager.service.OptimizationService;
import com.ecowaste.manager.service.StatisticsService;
import com.ecowaste.manager.service.RouteRecommendationService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/routes")
@CrossOrigin(origins = "http://localhost:5173")
public class RouteController {

    private final RouteRepository repository;
    private final OptimizationService optimizationService;
    private final StatisticsService statisticsService;
    private final RouteRecommendationService recommendationService;

    public RouteController(RouteRepository repository, OptimizationService optimizationService,
            StatisticsService statisticsService, RouteRecommendationService recommendationService) {
        this.repository = repository;
        this.optimizationService = optimizationService;
        this.statisticsService = statisticsService;
        this.recommendationService = recommendationService;
    }

    @GetMapping
    public List<Route> getAll(@RequestParam(required = false) String municipality) {
        List<Route> all = repository.findAll();
        if (municipality != null && !municipality.isEmpty()) {
            return all.stream()
                    .filter(r -> municipality.equals(r.getMunicipality()))
                    .collect(java.util.stream.Collectors.toList());
        }
        return all;
    }

    @PostMapping
    public ResponseEntity<Route> createRoute(@RequestBody Route route) {
        return ResponseEntity.ok(repository.save(route));
    }

    @PostMapping("/optimize/{vehicleId}")
    public ResponseEntity<Route> createOptimizedRoute(@PathVariable String vehicleId) {
        try {
            Route route = optimizationService.createOptimizedRoute(vehicleId);
            if (route == null) {
                return ResponseEntity.noContent().build();
            }
            return ResponseEntity.ok(route);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PostMapping("/manual")
    @SuppressWarnings("unchecked")
    public ResponseEntity<?> createManualRoute(@RequestBody Map<String, Object> payload) {
        try {
            String vehicleId = (String) payload.get("vehicleId");
            List<String> containerIds = (List<String>) payload.get("containerIds");
            List<String> employeeIds = (List<String>) payload.get("employeeIds");
            String scheduledStartTime = (String) payload.get("scheduledStartTime"); // Optional

            Route route = optimizationService.createManualRoute(vehicleId, containerIds, employeeIds,
                    scheduledStartTime);
            return ResponseEntity.ok(route);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", "Internal server error"));
        }
    }

    @GetMapping("/stats")
    public Map<String, Object> getStats() {
        return Map.of(
                "totalCo2Saved", statisticsService.getTotalCo2Saved(),
                "totalRoutes", statisticsService.getTotalRoutes());
    }

    @PostMapping("/reset")
    public ResponseEntity<Void> reset() {
        optimizationService.resetSimulation();
        return ResponseEntity.ok().build();
    }

    @PostMapping("/recommend")
    public ResponseEntity<Map<String, Object>> recommendRoutes(@RequestParam(required = false) String municipality) {
        try {
            List<Route> recommendations = recommendationService.generateRecommendations(municipality);

            if (recommendations.isEmpty()) {
                return ResponseEntity.ok(Map.of(
                        "routes", recommendations,
                        "message", "No urgent containers or insufficient resources",
                        "strategy", "No recommendations at this time"));
            }

            // Calculate totals
            int totalContainers = recommendations.stream()
                    .mapToInt(r -> r.getContainerIds().size())
                    .sum();

            double totalCo2 = recommendations.stream()
                    .mapToDouble(Route::getCo2Saved)
                    .sum();

            String strategy = String.format(
                    "Generated %d route(s) to collect %d urgent containers using %d vehicles with optimal efficiency.",
                    recommendations.size(), totalContainers, recommendations.size());

            return ResponseEntity.ok(Map.of(
                    "routes", recommendations,
                    "strategy", strategy,
                    "totalContainers", totalContainers,
                    "estimatedCO2", totalCo2,
                    "vehiclesNeeded", recommendations.size()));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.internalServerError().build();
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteRoute(@PathVariable String id) {
        repository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
