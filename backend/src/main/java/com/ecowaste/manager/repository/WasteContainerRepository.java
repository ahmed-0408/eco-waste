package com.ecowaste.manager.repository;

import com.ecowaste.manager.model.WasteContainer;
import org.springframework.stereotype.Component;

@Component
public class WasteContainerRepository extends JAXBRepositoryImpl<WasteContainer> {
    public WasteContainerRepository() {
        super(WasteContainer.class, "data/containers.xml");
    }

    @Override
    public synchronized java.util.List<WasteContainer> findAll() {
        java.util.List<WasteContainer> items = super.findAll();
        boolean changed = false;
        for (WasteContainer item : items) {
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
