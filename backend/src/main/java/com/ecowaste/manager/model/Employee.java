package com.ecowaste.manager.model;

import jakarta.xml.bind.annotation.XmlAccessType;
import jakarta.xml.bind.annotation.XmlAccessorType;
import jakarta.xml.bind.annotation.XmlElement;
import jakarta.xml.bind.annotation.XmlRootElement;
import java.util.UUID;

@XmlRootElement(name = "employee")
@XmlAccessorType(XmlAccessType.FIELD)
public class Employee {
    @XmlElement(required = true)
    private String id;

    @XmlElement(required = true)
    private String name;

    @XmlElement(required = true)
    private String role; // DRIVER, COLLECTOR

    @XmlElement(required = true)
    private String status; // AVAILABLE, BUSY, OFF_DUTY
    @XmlElement(required = true)
    private String email;
    @XmlElement(required = true)
    private String phone;
    @XmlElement(required = true)
    private String password;

    @XmlElement(required = true)
    private String municipality = "Tunis";

    public Employee() {
    }

    public Employee(String id, String name, String role, String status, String email, String phone, String password) {
        this.id = id;
        this.name = name;
        this.role = role;
        this.status = status;
        this.email = email;
        this.phone = phone;
        this.password = password;
        this.municipality = "Tunis";
    }

    public Employee(String name, String role) {
        this.id = UUID.randomUUID().toString();
        this.name = name;
        this.role = role;
        this.status = "AVAILABLE";
        this.password = "driver"; // Default password
        this.municipality = "Tunis";
    }

    // Getters and Setters
    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    @XmlElement(required = false)
    private String degree;

    public String getMunicipality() {
        return municipality;
    }

    public void setMunicipality(String municipality) {
        this.municipality = municipality;
    }

    public String getDegree() {
        return degree;
    }

    public void setDegree(String degree) {
        this.degree = degree;
    }
}
