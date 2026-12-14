package com.ecowaste.manager.model;

import jakarta.xml.bind.annotation.XmlAccessType;
import jakarta.xml.bind.annotation.XmlAccessorType;
import jakarta.xml.bind.annotation.XmlElement;
import jakarta.xml.bind.annotation.XmlRootElement;

@XmlRootElement(name = "admin")
@XmlAccessorType(XmlAccessType.FIELD)
public class Admin {
    @XmlElement(required = true)
    private String id;

    @XmlElement(required = true)
    private String username; // Matches municipality name usually

    @XmlElement(required = true)
    private String password;

    @XmlElement(required = true)
    private String municipality;

    @XmlElement(required = false)
    private String email;

    @XmlElement(required = false)
    private Double centerLatitude;

    @XmlElement(required = false)
    private Double centerLongitude;

    @XmlElement(required = false)
    private Double radiusKm;

    public Admin() {
    }

    public Admin(String id, String username, String password, String municipality) {
        this.id = id;
        this.username = username;
        this.password = password;
        this.municipality = municipality;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public String getMunicipality() {
        return municipality;
    }

    public void setMunicipality(String municipality) {
        this.municipality = municipality;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public Double getCenterLatitude() {
        return centerLatitude;
    }

    public void setCenterLatitude(Double centerLatitude) {
        this.centerLatitude = centerLatitude;
    }

    public Double getCenterLongitude() {
        return centerLongitude;
    }

    public void setCenterLongitude(Double centerLongitude) {
        this.centerLongitude = centerLongitude;
    }

    public Double getRadiusKm() {
        return radiusKm;
    }

    public void setRadiusKm(Double radiusKm) {
        this.radiusKm = radiusKm;
    }
}
