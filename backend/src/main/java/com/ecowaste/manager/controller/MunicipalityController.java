package com.ecowaste.manager.controller;

import com.ecowaste.manager.model.MunicipalitySettings;
import com.ecowaste.manager.service.MunicipalityService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/settings/municipality")
public class MunicipalityController {

    private final MunicipalityService municipalityService;

    public MunicipalityController(MunicipalityService municipalityService) {
        this.municipalityService = municipalityService;
    }

    @GetMapping
    public MunicipalitySettings getSettings(
            @RequestParam(required = false, defaultValue = "Tunis") String municipality) {
        return municipalityService.getSettings(municipality);
    }

    @PutMapping
    public MunicipalitySettings updateSettings(@RequestBody MunicipalitySettings settings) {
        return municipalityService.updateSettings(settings);
    }

    @PostMapping("/calculate-minimum")
    public ResponseEntity<MunicipalitySettings> calculateMinimumArea(
            @RequestParam(required = false, defaultValue = "Tunis") String municipality) {
        return ResponseEntity.ok(municipalityService.calculateMinimumArea(municipality));
    }

    @GetMapping("/minimum-radius")
    public ResponseEntity<Double> getMinimumRadius(
            @RequestParam(required = false, defaultValue = "Tunis") String municipality) {
        return ResponseEntity.ok(municipalityService.calculateMinimumRadius(municipality));
    }

    @GetMapping("/validate-location")
    public ResponseEntity<Boolean> validateLocation(
            @RequestParam double latitude,
            @RequestParam double longitude,
            @RequestParam(required = false, defaultValue = "Tunis") String municipality) {
        boolean isValid = municipalityService.isLocationValid(latitude, longitude, municipality);
        return ResponseEntity.ok(isValid);
    }
}
