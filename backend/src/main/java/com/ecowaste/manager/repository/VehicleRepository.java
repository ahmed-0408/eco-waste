package com.ecowaste.manager.repository;

import com.ecowaste.manager.model.Vehicle;
import org.springframework.stereotype.Component;

@Component
public class VehicleRepository extends JAXBRepositoryImpl<Vehicle> {
    public VehicleRepository() {
        super(Vehicle.class, "data/vehicles.xml");
    }

    @Override
    public synchronized java.util.List<Vehicle> findAll() {
        java.util.List<Vehicle> items = super.findAll();
        boolean changed = false;
        for (Vehicle item : items) {
            if (item.getMunicipality() == null) {
                item.setMunicipality("Tunis");
                changed = true;
            }
        }
        if (changed) {
            saveAll(items);
        }
        return items;
    }
}
