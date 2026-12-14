package com.ecowaste.manager.controller;

import com.ecowaste.manager.service.SimulationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/simulation")
public class SimulationController {

    private final SimulationService simulationService;

    @Autowired
    public SimulationController(SimulationService simulationService) {
        this.simulationService = simulationService;
    }

    @PostMapping("/start")
    public void start() {
        simulationService.start();
    }

    @PostMapping("/stop")
    public void stop() {
        simulationService.stop();
    }

    @PostMapping("/reset")
    public void reset() {
        simulationService.reset();
    }

    @PostMapping("/reset-data")
    public void resetData() {
        simulationService.resetData();
    }

    @PostMapping("/tick")
    public Map<String, Object> tick() {
        simulationService.tick();
        return getStatus();
    }

    @PostMapping("/speed/{speed}")
    public void setSpeed(@PathVariable double speed) {
        simulationService.setSpeed(speed);
    }

    @GetMapping("/status")
    public Map<String, Object> getStatus() {
        Map<String, Object> status = new HashMap<>();
        status.put("currentTime", simulationService.getCurrentTime());
        status.put("running", simulationService.isRunning());
        status.put("speed", simulationService.getSpeed());
        return status;
    }

    @PostMapping("/routes/{id}/start")
    public void startRoute(@PathVariable String id) {
        simulationService.startRoute(id);
    }
}
