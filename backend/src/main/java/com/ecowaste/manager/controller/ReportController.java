package com.ecowaste.manager.controller;

import com.ecowaste.manager.model.Report;
import com.ecowaste.manager.model.WasteContainer;
import com.ecowaste.manager.repository.ReportRepository;
import com.ecowaste.manager.repository.WasteContainerRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/reports")

public class ReportController {

    @Autowired
    private ReportRepository reportRepository;

    @Autowired
    private WasteContainerRepository containerRepository;

    @GetMapping
    public List<Report> getAllReports(@RequestParam(required = false) String municipality) {
        List<Report> all = reportRepository.findAll();
        if (municipality != null && !municipality.isEmpty()) {
            return all.stream()
                    .filter(r -> municipality.equals(r.getMunicipality()))
                    .collect(java.util.stream.Collectors.toList());
        }
        return all;
    }

    @PostMapping
    public Report createReport(@RequestBody Report report) {
        if (report.getId() == null) {
            report.setId(java.util.UUID.randomUUID().toString());
        }
        if (report.getTimestamp() == null) {
            report.setTimestamp(java.time.Instant.now().toString());
        }
        if (report.getStatus() == null) {
            report.setStatus("PENDING");
        }
        if (report.getMunicipality() == null || report.getMunicipality().isEmpty()) {
            report.setMunicipality("Tunis");
        }
        return reportRepository.save(report);
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<Report> updateStatus(@PathVariable String id, @RequestBody String status) {
        System.out.println("[ReportController] Updating report " + id + " to status: " + status);

        Optional<Report> reportOpt = reportRepository.findById(id);
        if (reportOpt.isPresent()) {
            Report report = reportOpt.get();
            String previousStatus = report.getStatus();

            System.out.println(
                    "[ReportController] Report type: " + report.getType() + ", previous status: " + previousStatus);

            // If approving a new container request, create the container
            // Only if it wasn't already approved (prevent duplicates)
            if ("APPROVED".equals(status) && "NEW_CONTAINER".equals(report.getType())
                    && !"APPROVED".equals(previousStatus)) {
                System.out.println("[ReportController] Creating new container from report");
                WasteContainer newContainer = new WasteContainer();
                newContainer.setLatitude(report.getLatitude());
                newContainer.setLongitude(report.getLongitude());
                newContainer.setType(com.ecowaste.manager.model.WasteType
                        .valueOf(report.getSuggestedType() != null ? report.getSuggestedType() : "GENERAL"));
                newContainer.setCapacity(300.0); // Standard capacity: 300kg (matching all other containers)
                newContainer.setFillLevel(0.0); // Start empty
                newContainer.setFillRate(50.0); // Standard fill rate (kg/hour)
                newContainer.setLastCollection(java.time.Instant.now().toString()); // Set current time
                newContainer.setMunicipality(report.getMunicipality()); // Set municipality from report
                containerRepository.save(newContainer);
                System.out.println("[ReportController] New container created with ID: " + newContainer.getId());
            }

            // Update the status - this works for ALL report types
            report.setStatus(status);
            Report savedReport = reportRepository.save(report);

            System.out.println(
                    "[ReportController] Report status updated successfully: " + previousStatus + " -> " + status);
            return ResponseEntity.ok(savedReport);
        }
        System.out.println("[ReportController] Report not found: " + id);
        return ResponseEntity.notFound().build();
    }
}
