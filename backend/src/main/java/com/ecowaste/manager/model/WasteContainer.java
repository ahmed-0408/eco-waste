package com.ecowaste.manager.model;

import jakarta.xml.bind.annotation.XmlAccessType;
import jakarta.xml.bind.annotation.XmlAccessorType;
import jakarta.xml.bind.annotation.XmlRootElement;

@XmlRootElement(name = "wasteContainer")
@XmlAccessorType(XmlAccessType.FIELD)
public class WasteContainer {
    private String id;
    private double latitude;
    private double longitude;
    private WasteType type;
    private double fillLevel;
    private double fillRate = 50.0; // Quantity per hour (Liters/hour)
    private double capacity = 1100.0; // Total capacity in Liters
    private String lastCollection;
    private String municipality = "Tunis";

    public WasteContainer() {
    }

    public WasteContainer(String id, double latitude, double longitude, WasteType type, double fillLevel,
            String lastCollection) {
        this.id = id;
        this.latitude = latitude;
        this.longitude = longitude;
        this.type = type;
        this.fillLevel = fillLevel;
        this.lastCollection = lastCollection;
        this.municipality = "Tunis";
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public double getLatitude() {
        return latitude;
    }

    public void setLatitude(double latitude) {
        this.latitude = latitude;
    }

    public double getLongitude() {
        return longitude;
    }

    public void setLongitude(double longitude) {
        this.longitude = longitude;
    }

    public WasteType getType() {
        return type;
    }

    public void setType(WasteType type) {
        this.type = type;
    }

    public double getFillLevel() {
        return fillLevel;
    }

    public void setFillLevel(double fillLevel) {
        this.fillLevel = fillLevel;
    }

    public double getFillRate() {
        return fillRate;
    }

    public void setFillRate(double fillRate) {
        this.fillRate = fillRate;
    }

    public double getCapacity() {
        return capacity;
    }

    public void setCapacity(double capacity) {
        this.capacity = capacity;
    }

    public String getLastCollection() {
        return lastCollection;
    }

    public void setLastCollection(String lastCollection) {
        this.lastCollection = lastCollection;
    }

    public String getMunicipality() {
        return municipality;
    }

    public void setMunicipality(String municipality) {
        this.municipality = municipality;
    }
}
