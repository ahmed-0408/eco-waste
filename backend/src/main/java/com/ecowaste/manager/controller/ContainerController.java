package com.ecowaste.manager.controller;

import com.ecowaste.manager.model.WasteContainer;
import com.ecowaste.manager.repository.WasteContainerRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/containers")
public class ContainerController {

    private final WasteContainerRepository repository;
    private final com.ecowaste.manager.service.MunicipalityService municipalityService;

    public ContainerController(WasteContainerRepository repository,
            com.ecowaste.manager.service.MunicipalityService municipalityService) {
        this.repository = repository;
        this.municipalityService = municipalityService;
    }

    @GetMapping
    public List<WasteContainer> getAll(@RequestParam(required = false) String municipality) {
        List<WasteContainer> all = repository.findAll();
        if (municipality != null && !municipality.isEmpty()) {
            return all.stream()
                    .filter(c -> municipality.equals(c.getMunicipality()))
                    .collect(java.util.stream.Collectors.toList());
        }
        return all;
    }

    @GetMapping("/{id}")
    public ResponseEntity<WasteContainer> getById(@PathVariable String id) {
        return repository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody WasteContainer container) {
        if (!municipalityService.isLocationValid(container.getLatitude(), container.getLongitude())) {
            return ResponseEntity.badRequest().body("Container location is outside the municipality area.");
        }
        if (container.getId() == null) {
            container.setId(UUID.randomUUID().toString());
        }
        return ResponseEntity.ok(repository.save(container));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateContainer(@PathVariable String id,
            @RequestBody WasteContainer container) {
        if (!municipalityService.isLocationValid(container.getLatitude(), container.getLongitude())) {
            return ResponseEntity.badRequest().body("Container location is outside the municipality area.");
        }
        return repository.findById(id)
                .map(existing -> {
                    existing.setType(container.getType());
                    existing.setLatitude(container.getLatitude());
                    existing.setLongitude(container.getLongitude());
                    existing.setCapacity(container.getCapacity());
                    existing.setFillRate(container.getFillRate());
                    existing.setFillLevel(container.getFillLevel());
                    repository.save(existing);
                    return ResponseEntity.ok(existing);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/{id}/report")
    public ResponseEntity<WasteContainer> reportContainer(@PathVariable String id) {
        return repository.findById(id)
                .map(container -> {
                    container.setFillLevel(100.0);
                    repository.save(container);
                    return ResponseEntity.ok(container);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable String id) {
        System.out.println("Deleting container with ID: " + id);
        try {
            repository.deleteById(id);
            System.out.println("Successfully deleted container: " + id);
            return ResponseEntity.ok().build();
        } catch (Exception e) {
            System.err.println("Error deleting container: " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.internalServerError().build();
        }
    }

    @PostMapping("/{id}/collect")
    public ResponseEntity<WasteContainer> collect(@PathVariable String id) {
        return repository.findById(id)
                .map(container -> {
                    container.setFillLevel(0);
                    container.setLastCollection(java.time.Instant.now().toString());
                    return ResponseEntity.ok(repository.save(container));
                })
                .orElse(ResponseEntity.notFound().build());
    }
}
