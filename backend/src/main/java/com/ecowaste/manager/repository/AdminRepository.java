package com.ecowaste.manager.repository;

import com.ecowaste.manager.model.Admin;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public class AdminRepository extends JAXBRepositoryImpl<Admin> {

    public AdminRepository() {
        super(Admin.class, "data/admins.xml");

        // Initialize default admins if empty
        // Initialize default admins if missing
        java.util.List<Admin> currentAdmins = findAll();

        if (currentAdmins.stream().noneMatch(a -> a.getUsername().equalsIgnoreCase("Tunis"))) {
            Admin tunis = new Admin();
            tunis.setId("admin-tunis");
            tunis.setUsername("Tunis");
            tunis.setPassword("admin");
            tunis.setMunicipality("Tunis");
            tunis.setCenterLatitude(36.8065);
            tunis.setCenterLongitude(10.1815);
            tunis.setRadiusKm(10.0);
            save(tunis);
        }

        if (currentAdmins.stream().noneMatch(a -> a.getUsername().equalsIgnoreCase("Sfax"))) {
            Admin sfax = new Admin();
            sfax.setId("admin-sfax");
            sfax.setUsername("Sfax");
            sfax.setPassword("admin");
            sfax.setMunicipality("Sfax");
            sfax.setCenterLatitude(34.7406);
            sfax.setCenterLongitude(10.7603);
            sfax.setRadiusKm(10.0);
            save(sfax);
        }

        if (currentAdmins.stream().noneMatch(a -> a.getUsername().equalsIgnoreCase("gabes"))) {
            Admin gabes = new Admin();
            gabes.setId("admin-gabes");
            gabes.setUsername("gabes");
            gabes.setPassword("admin");
            gabes.setMunicipality("Gabes");
            gabes.setCenterLatitude(33.8815);
            gabes.setCenterLongitude(10.0982);
            gabes.setRadiusKm(10.0);
            save(gabes);
        }
    }

    public Optional<Admin> findByUsername(String username) {
        return findAll().stream()
                .filter(a -> a.getUsername().equalsIgnoreCase(username))
                .findFirst();
    }
}
