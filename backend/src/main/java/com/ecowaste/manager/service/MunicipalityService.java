package com.ecowaste.manager.service;

import com.ecowaste.manager.model.MunicipalitySettings;
import com.ecowaste.manager.model.WasteContainer;
import com.ecowaste.manager.repository.MunicipalitySettingsRepository;
import com.ecowaste.manager.repository.WasteContainerRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class MunicipalityService {

    private final MunicipalitySettingsRepository settingsRepository;
    private final WasteContainerRepository containerRepository;

    public MunicipalityService(MunicipalitySettingsRepository settingsRepository,
            WasteContainerRepository containerRepository) {
        this.settingsRepository = settingsRepository;
        this.containerRepository = containerRepository;
    }

    /**
     * Get municipality settings from XML file (Default Tunis)
     */
    public MunicipalitySettings getSettings() {
        return getSettings("Tunis");
    }

    public MunicipalitySettings getSettings(String municipalityName) {
        return settingsRepository.load(municipalityName);
    }

    /**
     * Update municipality settings and save to XML
     */
    public MunicipalitySettings updateSettings(MunicipalitySettings settings) {
        settingsRepository.save(settings);
        return settings;
    }

    /**
     * Calculate minimum area to contain all existing containers for a municipality
     */
    public MunicipalitySettings calculateMinimumArea(String municipalityName) {
        List<WasteContainer> allContainers = containerRepository.findAll();
        List<WasteContainer> containers = allContainers.stream()
                .filter(c -> municipalityName.equalsIgnoreCase(c.getMunicipality()))
                .collect(Collectors.toList());

        if (containers.isEmpty()) {
            // Return default if no containers
            MunicipalitySettings settings = new MunicipalitySettings();
            settings.setMunicipalityName(municipalityName);
            settingsRepository.save(settings);
            return settings;
        }

        // Calculate geographic center (centroid)
        double avgLat = containers.stream().mapToDouble(WasteContainer::getLatitude).average().orElse(36.8065);
        double avgLon = containers.stream().mapToDouble(WasteContainer::getLongitude).average().orElse(10.1815);

        // Calculate maximum distance from center to any container
        double maxDistance = containers.stream()
                .mapToDouble(c -> calculateDistance(avgLat, avgLon, c.getLatitude(), c.getLongitude()))
                .max()
                .orElse(10.0);

        // Add 10% buffer
        double radiusKm = maxDistance * 1.1;

        MunicipalitySettings settings = new MunicipalitySettings(municipalityName, avgLat, avgLon, radiusKm);
        settingsRepository.save(settings);
        return settings;
    }

    public MunicipalitySettings calculateMinimumArea() {
        return calculateMinimumArea("Tunis");
    }

    /**
     * Validate if a container location is within municipality area
     */
    public boolean isLocationValid(double latitude, double longitude, String municipalityName) {
        MunicipalitySettings settings = getSettings(municipalityName);
        double distance = calculateDistance(
                settings.getCenterLatitude(),
                settings.getCenterLongitude(),
                latitude,
                longitude);
        return distance <= settings.getRadiusKm();
    }

    // Legacy support
    public boolean isLocationValid(double latitude, double longitude) {
        return isLocationValid(latitude, longitude, "Tunis");
    }

    /**
     * Calculate distance between two coordinates using Haversine formula
     */
    private double calculateDistance(double lat1, double lon1, double lat2, double lon2) {
        final int R = 6371; // Radius of Earth in km

        double latDistance = Math.toRadians(lat2 - lat1);
        double lonDistance = Math.toRadians(lon2 - lon1);

        double a = Math.sin(latDistance / 2) * Math.sin(latDistance / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                        * Math.sin(lonDistance / 2) * Math.sin(lonDistance / 2);

        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

        return R * c; // Distance in km
    }

    public double calculateMinimumRadius(String municipalityName) {
        List<WasteContainer> allContainers = containerRepository.findAll();
        List<WasteContainer> containers = allContainers.stream()
                .filter(c -> municipalityName.equalsIgnoreCase(c.getMunicipality()))
                .collect(Collectors.toList());

        if (containers.isEmpty()) {
            return 1.0; // Default minimum
        }

        MunicipalitySettings settings = getSettings(municipalityName);
        double maxDistance = 0;

        for (WasteContainer container : containers) {
            double distance = calculateDistance(
                    settings.getCenterLatitude(),
                    settings.getCenterLongitude(),
                    container.getLatitude(),
                    container.getLongitude());
            if (distance > maxDistance) {
                maxDistance = distance;
            }
        }

        // Add 10% buffer
        return Math.max(1.0, maxDistance * 1.1);
    }

    public double calculateMinimumRadius() {
        return calculateMinimumRadius("Tunis");
    }
}
