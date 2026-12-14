package com.ecowaste.manager.model;

import jakarta.xml.bind.annotation.XmlAccessType;
import jakarta.xml.bind.annotation.XmlAccessorType;
import jakarta.xml.bind.annotation.XmlElement;
import jakarta.xml.bind.annotation.XmlElementWrapper;
import jakarta.xml.bind.annotation.XmlRootElement;
import java.util.List;

@XmlRootElement(name = "route")
@XmlAccessorType(XmlAccessType.FIELD)
public class Route {
    private String id;
    private String assignedVehicleId;

    @XmlElementWrapper(name = "containerIds")
    @XmlElement(name = "containerId")
    private List<String> containerIds;

    private double co2Saved;

    private String status = "COMPLETED"; // PLANNED, SCHEDULED, ACTIVE, COMPLETED
    private String startTime; // ISO Date Time
    private String completedTime; // ISO Date Time
    private String scheduledStartTime; // ISO Date Time - when the route should start (for scheduling)
    private long estimatedDuration; // Minutes
    private double co2Emitted; // kg CO2 emitted during this route
    private int currentStopIndex = 0; // Track which stop the vehicle is at

    @XmlElementWrapper(name = "assignedEmployeeIds")
    @XmlElement(name = "employeeId")
    private List<String> assignedEmployeeIds;

    @XmlElementWrapper(name = "routeStops")
    @XmlElement(name = "stop")
    private List<RouteStop> routeStops;

    private String municipality = "Tunis";

    public Route() {
    }

    public Route(String id, String assignedVehicleId, List<String> containerIds, double co2Saved) {
        this.id = id;
        this.assignedVehicleId = assignedVehicleId;
        this.containerIds = containerIds;
        this.co2Saved = co2Saved;
        this.status = "PLANNED";
        this.municipality = "Tunis";
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getAssignedVehicleId() {
        return assignedVehicleId;
    }

    public void setAssignedVehicleId(String assignedVehicleId) {
        this.assignedVehicleId = assignedVehicleId;
    }

    public List<String> getContainerIds() {
        return containerIds;
    }

    public void setContainerIds(List<String> containerIds) {
        this.containerIds = containerIds;
    }

    public double getCo2Saved() {
        return co2Saved;
    }

    public void setCo2Saved(double co2Saved) {
        this.co2Saved = co2Saved;
    }

    public String getStatus() {
        return status == null ? "COMPLETED" : status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getStartTime() {
        return startTime;
    }

    public void setStartTime(String startTime) {
        this.startTime = startTime;
    }

    public long getEstimatedDuration() {
        return estimatedDuration;
    }

    public void setEstimatedDuration(long estimatedDuration) {
        this.estimatedDuration = estimatedDuration;
    }

    public List<String> getAssignedEmployeeIds() {
        return assignedEmployeeIds;
    }

    public void setAssignedEmployeeIds(List<String> assignedEmployeeIds) {
        this.assignedEmployeeIds = assignedEmployeeIds;
    }

    public int getCurrentStopIndex() {
        return currentStopIndex;
    }

    public void setCurrentStopIndex(int currentStopIndex) {
        this.currentStopIndex = currentStopIndex;
    }

    public String getCompletedTime() {
        return completedTime;
    }

    public void setCompletedTime(String completedTime) {
        this.completedTime = completedTime;
    }

    public List<RouteStop> getRouteStops() {
        return routeStops;
    }

    public void setRouteStops(List<RouteStop> routeStops) {
        this.routeStops = routeStops;
    }

    public String getMunicipality() {
        return municipality;
    }

    public void setMunicipality(String municipality) {
        this.municipality = municipality;
    }

    public String getScheduledStartTime() {
        return scheduledStartTime;
    }

    public void setScheduledStartTime(String scheduledStartTime) {
        this.scheduledStartTime = scheduledStartTime;
    }

    public double getCo2Emitted() {
        return co2Emitted;
    }

    public void setCo2Emitted(double co2Emitted) {
        this.co2Emitted = co2Emitted;
    }
}
