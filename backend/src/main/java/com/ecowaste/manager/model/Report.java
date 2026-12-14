package com.ecowaste.manager.model;

import jakarta.xml.bind.annotation.XmlAccessType;
import jakarta.xml.bind.annotation.XmlAccessorType;
import jakarta.xml.bind.annotation.XmlElement;
import jakarta.xml.bind.annotation.XmlRootElement;
import jakarta.xml.bind.annotation.XmlType;
import java.util.UUID;

@XmlRootElement(name = "report", namespace = "http://ecowaste.manager/schema")
@XmlType(namespace = "http://ecowaste.manager/schema")
@XmlAccessorType(XmlAccessType.FIELD)
public class Report {
    @XmlElement(required = true)
    private String id;

    @XmlElement(required = true)
    private String type; // NEW_CONTAINER, CONTAINER_ISSUE, VEHICLE_ISSUE

    @XmlElement(required = true)
    private String status; // PENDING, APPROVED, REJECTED, RESOLVED

    private String description;

    @XmlElement(required = true)
    private String timestamp;

    private Double latitude;
    private Double longitude;
    private String targetId;
    private String suggestedType;

    public Report() {
    }

    public Report(String type, String description, String targetId) {
        this.id = UUID.randomUUID().toString();
        this.type = type;
        this.description = description;
        this.targetId = targetId;
        this.status = "PENDING";
        this.timestamp = java.time.Instant.now().toString();
    }

    // Getters and Setters
    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(String timestamp) {
        this.timestamp = timestamp;
    }

    public Double getLatitude() {
        return latitude;
    }

    public void setLatitude(Double latitude) {
        this.latitude = latitude;
    }

    public Double getLongitude() {
        return longitude;
    }

    public void setLongitude(Double longitude) {
        this.longitude = longitude;
    }

    public String getTargetId() {
        return targetId;
    }

    public void setTargetId(String targetId) {
        this.targetId = targetId;
    }

    public String getSuggestedType() {
        return suggestedType;
    }

    public void setSuggestedType(String suggestedType) {
        this.suggestedType = suggestedType;
    }

    private String municipality = "Tunis";

    public String getMunicipality() {
        return municipality;
    }

    public void setMunicipality(String municipality) {
        this.municipality = municipality;
    }
}
