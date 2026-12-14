package com.ecowaste.manager.model;

import jakarta.xml.bind.annotation.XmlAccessType;
import jakarta.xml.bind.annotation.XmlAccessorType;
import jakarta.xml.bind.annotation.XmlRootElement;

@XmlRootElement(name = "municipalitySettings", namespace = "http://ecowaste.manager/schema")
@XmlAccessorType(XmlAccessType.FIELD)
public class MunicipalitySettings {

    private String municipalityName;
    private double centerLatitude;
    private double centerLongitude;
    private double radiusKm;

    public MunicipalitySettings() {
        // Default: Tunis center with 10km radius
        this.municipalityName = "Tunis";
        this.centerLatitude = 36.8065;
        this.centerLongitude = 10.1815;
        this.radiusKm = 10.0;
    }

    public MunicipalitySettings(String municipalityName, double centerLatitude, double centerLongitude,
            double radiusKm) {
        this.municipalityName = municipalityName;
        this.centerLatitude = centerLatitude;
        this.centerLongitude = centerLongitude;
        this.radiusKm = radiusKm;
    }

    // Legacy constructor for compat if needed, default to Tunis
    public MunicipalitySettings(double centerLatitude, double centerLongitude, double radiusKm) {
        this.municipalityName = "Tunis";
        this.centerLatitude = centerLatitude;
        this.centerLongitude = centerLongitude;
        this.radiusKm = radiusKm;
    }

    // Getters and Setters
    public String getMunicipalityName() {
        return municipalityName;
    }

    public void setMunicipalityName(String municipalityName) {
        this.municipalityName = municipalityName;
    }

    public double getCenterLatitude() {
        return centerLatitude;
    }

    public void setCenterLatitude(double centerLatitude) {
        this.centerLatitude = centerLatitude;
    }

    public double getCenterLongitude() {
        return centerLongitude;
    }

    public void setCenterLongitude(double centerLongitude) {
        this.centerLongitude = centerLongitude;
    }

    public double getRadiusKm() {
        return radiusKm;
    }

    public void setRadiusKm(double radiusKm) {
        this.radiusKm = radiusKm;
    }
}
