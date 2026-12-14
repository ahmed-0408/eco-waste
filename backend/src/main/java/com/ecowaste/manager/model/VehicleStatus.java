package com.ecowaste.manager.model;

import jakarta.xml.bind.annotation.XmlEnum;
import jakarta.xml.bind.annotation.XmlType;

@XmlType(name = "vehicleStatus")
@XmlEnum
public enum VehicleStatus {
    AVAILABLE,
    ON_ROUTE,
    MAINTENANCE
}
