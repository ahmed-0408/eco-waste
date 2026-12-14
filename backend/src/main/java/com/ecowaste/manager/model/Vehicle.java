package com.ecowaste.manager.model;

import jakarta.xml.bind.annotation.XmlAccessType;
import jakarta.xml.bind.annotation.XmlAccessorType;
import jakarta.xml.bind.annotation.XmlRootElement;

@XmlRootElement(name = "vehicle")
@XmlAccessorType(XmlAccessType.FIELD)
public class Vehicle {
    private String id;
    private String plateNumber;
    private VehicleStatus status;

    private double capacity;
    private double co2EmissionRate; // kg CO2 per hour
    private String municipality = "Tunis";

    public Vehicle() {
        this.co2EmissionRate = 2.5; // Default: 2.5 kg CO2/hour for waste trucks
    }

    public Vehicle(String id, String plateNumber, VehicleStatus status, double capacity) {
        this.id = id;
        this.plateNumber = plateNumber;
        this.status = status;
        this.capacity = capacity;
        this.co2EmissionRate = 2.5; // Default
        this.municipality = "Tunis";
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getPlateNumber() {
        return plateNumber;
    }

    public void setPlateNumber(String plateNumber) {
        this.plateNumber = plateNumber;
    }

    public VehicleStatus getStatus() {
        return status;
    }

    public void setStatus(VehicleStatus status) {
        this.status = status;
    }

    public double getCapacity() {
        return capacity;
    }

    public void setCapacity(double capacity) {
        this.capacity = capacity;
    }

    public double getCo2EmissionRate() {
        return co2EmissionRate;
    }

    public void setCo2EmissionRate(double co2EmissionRate) {
        this.co2EmissionRate = co2EmissionRate;
    }

    public String getMunicipality() {
        return municipality;
    }

    public void setMunicipality(String municipality) {
        this.municipality = municipality;
    }
}
