package com.ecowaste.manager.repository;

import com.ecowaste.manager.model.MunicipalitySettings;
import jakarta.xml.bind.JAXBContext;
import jakarta.xml.bind.Marshaller;
import jakarta.xml.bind.Unmarshaller;
import org.springframework.stereotype.Repository;

import java.io.File;

@Repository
public class MunicipalitySettingsRepository {

    private String getFilePath(String municipalityName) {
        if (municipalityName == null || municipalityName.isEmpty() || "Tunis".equalsIgnoreCase(municipalityName)) {
            return "data/municipality_settings.xml"; // Default/Legacy
        }
        return "data/municipality_settings_" + municipalityName.toLowerCase() + ".xml";
    }

    /**
     * Load municipality settings from XML file
     */
    public MunicipalitySettings load() {
        return load("Tunis");
    }

    public MunicipalitySettings load(String municipalityName) {
        try {
            File file = new File(getFilePath(municipalityName));
            if (!file.exists()) {
                // Return default settings if file doesn't exist
                MunicipalitySettings settings = new MunicipalitySettings();
                settings.setMunicipalityName(municipalityName);
                if ("Sfax".equalsIgnoreCase(municipalityName)) {
                    settings.setCenterLatitude(34.7406);
                    settings.setCenterLongitude(10.7603);
                    settings.setRadiusKm(10.0);
                }
                return settings;
            }

            JAXBContext context = JAXBContext.newInstance(MunicipalitySettings.class);
            Unmarshaller unmarshaller = context.createUnmarshaller();
            MunicipalitySettings settings = (MunicipalitySettings) unmarshaller.unmarshal(file);
            // Ensure name is set if missing in older files
            if (settings.getMunicipalityName() == null || settings.getMunicipalityName().isEmpty()) {
                settings.setMunicipalityName(municipalityName);
            }
            return settings;
        } catch (Exception e) {
            e.printStackTrace();
            MunicipalitySettings s = new MunicipalitySettings();
            s.setMunicipalityName(municipalityName);
            return s;
        }
    }

    /**
     * Save municipality settings to XML file
     */
    public void save(MunicipalitySettings settings) {
        try {
            File file = new File(getFilePath(settings.getMunicipalityName()));
            file.getParentFile().mkdirs(); // Create directory if it doesn't exist

            JAXBContext context = JAXBContext.newInstance(MunicipalitySettings.class);
            Marshaller marshaller = context.createMarshaller();
            marshaller.setProperty(Marshaller.JAXB_FORMATTED_OUTPUT, true);
            marshaller.marshal(settings, file);
        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}
