package com.ecowaste.manager.controller;

import com.ecowaste.manager.model.Route;
import com.ecowaste.manager.model.Vehicle;
import com.ecowaste.manager.model.VehicleStatus;
import com.ecowaste.manager.model.WasteContainer;
import com.ecowaste.manager.repository.RouteRepository;
import com.ecowaste.manager.repository.VehicleRepository;
import com.ecowaste.manager.repository.WasteContainerRepository;
import jakarta.xml.bind.JAXBContext;
import jakarta.xml.bind.JAXBException;
import jakarta.xml.bind.Marshaller;
import jakarta.xml.bind.annotation.XmlElement;
import jakarta.xml.bind.annotation.XmlRootElement;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.StringWriter;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@RestController
@RequestMapping("/api/data")
@SuppressWarnings("null")
public class ImportExportController {

    private final RouteRepository routeRepository;
    private final VehicleRepository vehicleRepository;
    private final WasteContainerRepository containerRepository;
    private final com.ecowaste.manager.repository.EmployeeRepository employeeRepository;
    private final com.ecowaste.manager.service.MunicipalityService municipalityService;

    public ImportExportController(RouteRepository routeRepository,
            VehicleRepository vehicleRepository,
            WasteContainerRepository containerRepository,
            com.ecowaste.manager.repository.EmployeeRepository employeeRepository,
            com.ecowaste.manager.service.MunicipalityService municipalityService) {
        this.routeRepository = routeRepository;
        this.vehicleRepository = vehicleRepository;
        this.containerRepository = containerRepository;
        this.employeeRepository = employeeRepository;
        this.municipalityService = municipalityService;
    }

    // JAXB Wrapper classes to demonstrate XML serialization
    @XmlRootElement(name = "containers")
    public static class ContainersWrapper {
        private List<WasteContainer> containers;

        public ContainersWrapper() {
        }

        public ContainersWrapper(List<WasteContainer> containers) {
            this.containers = containers;
        }

        @XmlElement(name = "container")
        public List<WasteContainer> getContainers() {
            return containers;
        }

        public void setContainers(List<WasteContainer> containers) {
            this.containers = containers;
        }
    }

    @XmlRootElement(name = "vehicles")
    public static class VehiclesWrapper {
        private List<Vehicle> vehicles;

        public VehiclesWrapper() {
        }

        public VehiclesWrapper(List<Vehicle> vehicles) {
            this.vehicles = vehicles;
        }

        @XmlElement(name = "vehicle")
        public List<Vehicle> getVehicles() {
            return vehicles;
        }

        public void setVehicles(List<Vehicle> vehicles) {
            this.vehicles = vehicles;
        }
    }

    @XmlRootElement(name = "routes")
    public static class RoutesWrapper {
        private List<Route> routes;

        public RoutesWrapper() {
        }

        public RoutesWrapper(List<Route> routes) {
            this.routes = routes;
        }

        @XmlElement(name = "route")
        public List<Route> getRoutes() {
            return routes;
        }

        public void setRoutes(List<Route> routes) {
            this.routes = routes;
        }
    }

    @XmlRootElement(name = "employees")
    public static class EmployeesWrapper {
        private List<com.ecowaste.manager.model.Employee> employees;

        public EmployeesWrapper() {
        }

        public EmployeesWrapper(List<com.ecowaste.manager.model.Employee> employees) {
            this.employees = employees;
        }

        @XmlElement(name = "employee")
        public List<com.ecowaste.manager.model.Employee> getEmployees() {
            return employees;
        }

        public void setEmployees(List<com.ecowaste.manager.model.Employee> employees) {
            this.employees = employees;
        }
    }

    /**
     * Result object for import operations
     * Tracks how many items were added, updated, or skipped
     */
    public static class ImportResult {
        private int added = 0;
        private int updated = 0;
        private int skipped = 0;
        private int total = 0;

        public ImportResult() {
        }

        public void incrementAdded() {
            added++;
            total++;
        }

        public void incrementUpdated() {
            updated++;
            total++;
        }

        public void incrementSkipped() {
            skipped++;
            total++;
        }

        public int getAdded() {
            return added;
        }

        public int getUpdated() {
            return updated;
        }

        public int getSkipped() {
            return skipped;
        }

        public int getTotal() {
            return total;
        }

        public void setAdded(int added) {
            this.added = added;
        }

        public void setUpdated(int updated) {
            this.updated = updated;
        }

        public void setSkipped(int skipped) {
            this.skipped = skipped;
        }

        public void setTotal(int total) {
            this.total = total;
        }
    }

    /**
     * Export data as XML using JAXB Marshalling
     * Demonstrates XML serialization with JAXB annotations
     */
    @GetMapping("/export/{type}")
    public ResponseEntity<String> exportData(@PathVariable String type) throws JAXBException {
        System.out.println("[Export] Request for type: " + type);

        JAXBContext context;
        Object wrapper;

        switch (type.toLowerCase()) {
            case "containers":
                context = JAXBContext.newInstance(ContainersWrapper.class);
                wrapper = new ContainersWrapper(containerRepository.findAll());
                break;
            case "vehicles":
                context = JAXBContext.newInstance(VehiclesWrapper.class);
                wrapper = new VehiclesWrapper(vehicleRepository.findAll());
                break;
            case "routes":
                context = JAXBContext.newInstance(RoutesWrapper.class);
                wrapper = new RoutesWrapper(routeRepository.findAll());
                break;
            case "employees":
                context = JAXBContext.newInstance(EmployeesWrapper.class);
                wrapper = new EmployeesWrapper(employeeRepository.findAll());
                break;
            default:
                System.out.println("[Export] Invalid type: " + type);
                return ResponseEntity.badRequest().body("Invalid export type");
        }

        Marshaller marshaller = context.createMarshaller();
        marshaller.setProperty(Marshaller.JAXB_FORMATTED_OUTPUT, true);

        StringWriter writer = new StringWriter();
        marshaller.marshal(wrapper, writer);

        System.out.println("[Export] Generated XML, size: " + writer.toString().length() + " bytes");

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + type + ".xml\"")
                .contentType(MediaType.APPLICATION_XML)
                .body(writer.toString());
    }

    @PostMapping("/export/{type}/selected")
    public ResponseEntity<String> exportSelected(@PathVariable String type, @RequestBody List<String> ids)
            throws JAXBException {
        System.out.println("[ExportSelected] Request for type: " + type + ", IDs count: " + ids.size());
        System.out.println("[ExportSelected] IDs: " + ids);

        JAXBContext context;
        Object wrapper;

        switch (type.toLowerCase()) {
            case "containers":
                List<WasteContainer> selectedContainers = ids.stream()
                        .map(containerRepository::findById)
                        .filter(opt -> opt.isPresent())
                        .map(opt -> opt.get())
                        .toList();
                System.out.println("[ExportSelected] Found " + selectedContainers.size() + " containers");
                context = JAXBContext.newInstance(ContainersWrapper.class);
                wrapper = new ContainersWrapper(selectedContainers);
                break;
            case "vehicles":
                List<Vehicle> selectedVehicles = ids.stream()
                        .map(vehicleRepository::findById)
                        .filter(opt -> opt.isPresent())
                        .map(opt -> opt.get())
                        .toList();
                System.out.println("[ExportSelected] Found " + selectedVehicles.size() + " vehicles");
                context = JAXBContext.newInstance(VehiclesWrapper.class);
                wrapper = new VehiclesWrapper(selectedVehicles);
                break;
            case "routes":
                List<Route> selectedRoutes = ids.stream()
                        .map(routeRepository::findById)
                        .filter(opt -> opt.isPresent())
                        .map(opt -> opt.get())
                        .toList();
                System.out.println("[ExportSelected] Found " + selectedRoutes.size() + " routes");
                context = JAXBContext.newInstance(RoutesWrapper.class);
                wrapper = new RoutesWrapper(selectedRoutes);
                break;
            case "employees":
                List<com.ecowaste.manager.model.Employee> selectedEmployees = ids.stream()
                        .map(employeeRepository::findById)
                        .filter(opt -> opt.isPresent())
                        .map(opt -> opt.get())
                        .toList();
                System.out.println("[ExportSelected] Found " + selectedEmployees.size() + " employees");
                context = JAXBContext.newInstance(EmployeesWrapper.class);
                wrapper = new EmployeesWrapper(selectedEmployees);
                break;
            default:
                System.out.println("[ExportSelected] Invalid type: " + type);
                return ResponseEntity.badRequest().body("Invalid export type");
        }

        Marshaller marshaller = context.createMarshaller();
        marshaller.setProperty(Marshaller.JAXB_FORMATTED_OUTPUT, true);

        StringWriter writer = new StringWriter();
        marshaller.marshal(wrapper, writer);

        String xmlContent = writer.toString();
        System.out.println("[ExportSelected] Generated XML, size: " + xmlContent.length() + " bytes");

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + type + "_selected.xml\"")
                .contentType(MediaType.APPLICATION_XML)
                .body(xmlContent);
    }

    /**
     * Generate route optimization report
     */
    @GetMapping("/export/report")
    public ResponseEntity<String> exportOptimizationReport() {
        try {
            List<Route> routes = routeRepository.findAll();
            List<Vehicle> vehicles = vehicleRepository.findAll();
            List<WasteContainer> containers = containerRepository.findAll();

            StringBuilder report = new StringBuilder();
            report.append("=".repeat(80)).append("\n");
            report.append("ROUTE OPTIMIZATION REPORT\n");
            report.append("Generated: ")
                    .append(LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")))
                    .append("\n");
            report.append("=".repeat(80)).append("\n\n");

            // Summary
            report.append("SUMMARY\n");
            report.append("-".repeat(80)).append("\n");
            report.append(String.format("Total Routes: %d\n", routes.size()));
            report.append(String.format("Total Vehicles: %d\n", vehicles.size()));
            report.append(String.format("Total Containers: %d\n", containers.size()));

            long availableVehicles = vehicles.stream().filter(v -> v.getStatus() == VehicleStatus.AVAILABLE).count();
            long onRouteVehicles = vehicles.stream().filter(v -> v.getStatus() == VehicleStatus.ON_ROUTE).count();
            report.append(String.format("Available Vehicles: %d\n", availableVehicles));
            report.append(String.format("On Route Vehicles: %d\n", onRouteVehicles));

            double totalCO2Saved = routes.stream().mapToDouble(Route::getCo2Saved).sum();
            report.append(String.format("Total CO₂ Saved: %.2f kg\n\n", totalCO2Saved));

            // Routes Detail
            report.append("ROUTE DETAILS\n");
            report.append("-".repeat(80)).append("\n");
            for (Route route : routes) {
                report.append(String.format("\nRoute ID: %s\n", route.getId()));
                report.append(String.format("  Assigned Vehicle: %s\n", route.getAssignedVehicleId()));
                report.append(String.format("  CO₂ Saved: %.2f kg\n", route.getCo2Saved()));
                report.append(String.format("  Containers: %d\n", route.getContainerIds().size()));
                report.append(String.format("  Container IDs: %s\n", String.join(", ", route.getContainerIds())));
            }

            report.append("\n").append("=".repeat(80)).append("\n");
            report.append("END OF REPORT\n");
            report.append("=".repeat(80)).append("\n");

            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=route_optimization_report.txt")
                    .contentType(MediaType.TEXT_PLAIN)
                    .body(report.toString());
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.internalServerError().build();
        }
    }

    /**
     * Import XML data - demonstrates JAXB unmarshalling with XSD Validation
     * Tracks which items were added (new), updated (existing, modified), or skipped
     * (existing, no changes)
     */
    @PostMapping("/import/{type}")
    public ResponseEntity<?> importData(@PathVariable String type,
            @RequestParam("file") MultipartFile file) {
        try {
            // Read XML content
            String xmlContent = new String(file.getBytes());
            ImportResult result = new ImportResult();

            // Validate XML against XSD if available
            try {
                validateXml(xmlContent, type);
            } catch (Exception e) {
                return ResponseEntity.badRequest().body("XML Validation Failed: " + e.getMessage());
            }

            switch (type) {
                case "containers":
                    JAXBContext containerContext = JAXBContext.newInstance(ContainersWrapper.class);
                    jakarta.xml.bind.Unmarshaller containerUnmarshaller = containerContext.createUnmarshaller();
                    ContainersWrapper containerWrapper = (ContainersWrapper) containerUnmarshaller.unmarshal(
                            new java.io.StringReader(xmlContent));

                    // Process each imported container
                    for (WasteContainer container : containerWrapper.getContainers()) {
                        // Validate location
                        if (!municipalityService.isLocationValid(container.getLatitude(), container.getLongitude())) {
                            result.incrementSkipped();
                            continue;
                        }

                        java.util.Optional<WasteContainer> existing = containerRepository.findById(container.getId());

                        if (existing.isPresent()) {
                            // Item exists - check if it's different
                            WasteContainer existingContainer = existing.get();
                            if (hasChanged(existingContainer, container)) {
                                containerRepository.save(container);
                                result.incrementUpdated();
                            } else {
                                result.incrementSkipped();
                            }
                        } else {
                            // New item
                            containerRepository.save(container);
                            result.incrementAdded();
                        }
                    }
                    return ResponseEntity.ok(result);

                case "vehicles":
                    JAXBContext vehicleContext = JAXBContext.newInstance(VehiclesWrapper.class);
                    jakarta.xml.bind.Unmarshaller vehicleUnmarshaller = vehicleContext.createUnmarshaller();
                    VehiclesWrapper vehicleWrapper = (VehiclesWrapper) vehicleUnmarshaller.unmarshal(
                            new java.io.StringReader(xmlContent));

                    // Process each imported vehicle
                    for (Vehicle vehicle : vehicleWrapper.getVehicles()) {
                        java.util.Optional<Vehicle> existing = vehicleRepository.findById(vehicle.getId());

                        if (existing.isPresent()) {
                            // Item exists - check if it's different
                            Vehicle existingVehicle = existing.get();
                            if (hasChangedVehicle(existingVehicle, vehicle)) {
                                vehicleRepository.save(vehicle);
                                result.incrementUpdated();
                            } else {
                                result.incrementSkipped();
                            }
                        } else {
                            // New item
                            vehicleRepository.save(vehicle);
                            result.incrementAdded();
                        }
                    }
                    return ResponseEntity.ok(result);

                case "employees":
                    JAXBContext employeeContext = JAXBContext.newInstance(EmployeesWrapper.class);
                    jakarta.xml.bind.Unmarshaller employeeUnmarshaller = employeeContext.createUnmarshaller();
                    EmployeesWrapper employeeWrapper = (EmployeesWrapper) employeeUnmarshaller.unmarshal(
                            new java.io.StringReader(xmlContent));

                    // Process each imported employee
                    for (com.ecowaste.manager.model.Employee employee : employeeWrapper.getEmployees()) {
                        java.util.Optional<com.ecowaste.manager.model.Employee> existing = employeeRepository
                                .findById(employee.getId());

                        if (existing.isPresent()) {
                            // Item exists - update
                            employeeRepository.save(employee);
                            result.incrementUpdated();
                        } else {
                            // New item
                            if (employee.getPassword() == null || employee.getPassword().isEmpty()) {
                                employee.setPassword("driver"); // Default password for imported employees
                            }
                            employeeRepository.save(employee);
                            result.incrementAdded();
                        }
                    }
                    return ResponseEntity.ok(result);

                case "routes":
                    JAXBContext routeContext = JAXBContext.newInstance(RoutesWrapper.class);
                    jakarta.xml.bind.Unmarshaller routeUnmarshaller = routeContext.createUnmarshaller();
                    RoutesWrapper routeWrapper = (RoutesWrapper) routeUnmarshaller.unmarshal(
                            new java.io.StringReader(xmlContent));

                    // Process each imported route
                    for (Route route : routeWrapper.getRoutes()) {
                        java.util.Optional<Route> existing = routeRepository.findById(route.getId());

                        if (existing.isPresent()) {
                            routeRepository.save(route);
                            result.incrementUpdated();
                        } else {
                            routeRepository.save(route);
                            result.incrementAdded();
                        }
                    }
                    return ResponseEntity.ok(result);

                default:
                    return ResponseEntity.badRequest().body("Unknown type: " + type);
            }
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.internalServerError().build();
        }
    }

    /**
     * Validate XML content against XSD schema
     */
    private void validateXml(String xmlContent, String type) throws Exception {
        // Use the unified schema for all types
        java.net.URL schemaUrl = getClass().getResource("/xsd/ecowaste.xsd");
        if (schemaUrl == null) {
            throw new RuntimeException("Unified schema 'ecowaste.xsd' not found!");
        }

        javax.xml.validation.SchemaFactory factory = javax.xml.validation.SchemaFactory
                .newInstance(javax.xml.XMLConstants.W3C_XML_SCHEMA_NS_URI);
        javax.xml.validation.Schema schema = factory.newSchema(schemaUrl);
        javax.xml.validation.Validator validator = schema.newValidator();
        validator.validate(new javax.xml.transform.stream.StreamSource(new java.io.StringReader(xmlContent)));
    }

    /**
     * Helper to check if a container has changed
     */
    private boolean hasChanged(WasteContainer existing, WasteContainer imported) {
        return existing.getFillLevel() != imported.getFillLevel() ||
                !existing.getType().equals(imported.getType()) ||
                existing.getLatitude() != imported.getLatitude() ||
                existing.getLongitude() != imported.getLongitude();
    }

    /**
     * Helper to check if a vehicle has changed
     */
    private boolean hasChangedVehicle(Vehicle existing, Vehicle imported) {
        return !existing.getPlateNumber().equals(imported.getPlateNumber()) ||
                existing.getStatus() != imported.getStatus();
    }
}
