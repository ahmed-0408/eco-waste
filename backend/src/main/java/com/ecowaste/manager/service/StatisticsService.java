package com.ecowaste.manager.service;

import com.ecowaste.manager.repository.RouteRepository;
import org.springframework.stereotype.Service;

@Service
public class StatisticsService {

    private final RouteRepository routeRepository;

    public StatisticsService(RouteRepository routeRepository) {
        this.routeRepository = routeRepository;
    }

    public double getTotalCo2Saved() {
        return routeRepository.findAll().stream()
                .mapToDouble(route -> route.getCo2Saved() != 0 ? route.getCo2Saved() : 0.0)
                .sum();
    }

    public long getTotalRoutes() {
        return routeRepository.findAll().size();
    }
}
