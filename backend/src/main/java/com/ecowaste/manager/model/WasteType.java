package com.ecowaste.manager.model;

import jakarta.xml.bind.annotation.XmlEnum;
import jakarta.xml.bind.annotation.XmlType;

@XmlType(name = "wasteType")
@XmlEnum
public enum WasteType {
    ORGANIC,
    PLASTIC,
    GLASS,
    GENERAL
}
