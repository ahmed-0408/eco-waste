package com.ecowaste.manager.config;

import com.ecowaste.manager.model.Employee;
import com.ecowaste.manager.model.Vehicle;
import com.ecowaste.manager.model.VehicleStatus;
import com.ecowaste.manager.model.WasteContainer;
import com.ecowaste.manager.model.WasteType;
import com.ecowaste.manager.repository.EmployeeRepository;
import com.ecowaste.manager.repository.RouteRepository;
import com.ecowaste.manager.repository.VehicleRepository;
import com.ecowaste.manager.repository.WasteContainerRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.Random;
import java.util.UUID;

@Configuration
public class DataInitializer {

    private final WasteContainerRepository containerRepository;
    private final VehicleRepository vehicleRepository;
    private final EmployeeRepository employeeRepository;
    private final RouteRepository routeRepository;
    private final Random random = new Random();

    public DataInitializer(WasteContainerRepository containerRepository, VehicleRepository vehicleRepository,
            EmployeeRepository employeeRepository, RouteRepository routeRepository) {
        this.containerRepository = containerRepository;
        this.vehicleRepository = vehicleRepository;
        this.employeeRepository = employeeRepository;
        this.routeRepository = routeRepository;
    }

    @Bean
    public CommandLineRunner initData() {
        return args -> {
            run();
        };
    }

    public void run() {
        // Only initialize if data is missing
        if (containerRepository.findAll().isEmpty()) {
            System.out.println("Initializing default data...");

            // Generate Containers (Empty, different rates)
            // Tunis Center
            createContainer(36.8065, 10.1815, WasteType.ORGANIC, "Tunis");
            createContainer(36.8100, 10.1850, WasteType.PLASTIC, "Tunis");
            createContainer(36.8000, 10.1750, WasteType.GLASS, "Tunis");
            createContainer(36.8050, 10.1900, WasteType.GENERAL, "Tunis");

            // Tunis - Les Berges du Lac 1
            createContainer(36.8305, 10.2300, WasteType.PLASTIC, "Tunis");
            createContainer(36.8310, 10.2320, WasteType.ORGANIC, "Tunis");
            createContainer(36.8290, 10.2280, WasteType.GENERAL, "Tunis");
            createContainer(36.8320, 10.2310, WasteType.GLASS, "Tunis");

            // Sfax Center (New Municipality)
            createContainer(34.7406, 10.7603, WasteType.ORGANIC, "Sfax");
            createContainer(34.7450, 10.7650, WasteType.PLASTIC, "Sfax");
            createContainer(34.7350, 10.7550, WasteType.GENERAL, "Sfax");
            createContainer(34.7420, 10.7620, WasteType.GLASS, "Sfax");

            // Generate Fleet (All Available)
            createVehicle("TUN-1234", "Tunis");
            createVehicle("TUN-5678", "Tunis");
            createVehicle("TUN-9012", "Tunis");
            createVehicle("SFX-3456", "Sfax"); // Sfax Vehicle
            createVehicle("SFX-7890", "Sfax"); // Sfax Vehicle

            // Generate Employees (All Available, Role: Employee)
            createEmployee("Ahmed Ben Ali", "Tunis");
            createEmployee("Sami Tounsi", "Tunis");
            createEmployee("Mohamed Salah", "Tunis");
            createEmployee("Karim Benzema", "Tunis");
            createEmployee("Leila Mansour", "Tunis");

            // Sfax Employees
            createEmployee("Fatma Zahra", "Sfax");
            createEmployee("Youssef Msakni", "Sfax");
            createEmployee("Ali Maaloul", "Sfax");
        }
    }

    public void resetToInitialState() {
        // Reset all containers to empty
        java.util.List<WasteContainer> containers = containerRepository.findAll();
        for (WasteContainer container : containers) {
            container.setFillLevel(0);
            containerRepository.save(container);
        }

        // Reset all vehicles to available
        java.util.List<Vehicle> vehicles = vehicleRepository.findAll();
        for (Vehicle vehicle : vehicles) {
            vehicle.setStatus(VehicleStatus.AVAILABLE);
            vehicleRepository.save(vehicle);
        }

        // Reset all employees to available
        java.util.List<Employee> employees = employeeRepository.findAll();
        for (Employee employee : employees) {
            employee.setStatus("AVAILABLE");
            employeeRepository.save(employee);
        }

        // Delete all routes
        routeRepository.deleteAll();
    }

    private void createContainer(double lat, double lng, WasteType type, String municipality) {
        WasteContainer c = new WasteContainer();
        c.setId(UUID.randomUUID().toString());
        c.setLatitude(lat);
        c.setLongitude(lng);
        c.setType(type);
        c.setFillLevel(0); // Empty
        c.setCapacity(300.0); // Fixed capacity 300kg
        c.setFillRate(20 + random.nextDouble() * 80); // Random rate 20-100 L/hr
        c.setLastCollection(java.time.Instant.now().toString());
        c.setMunicipality(municipality);
        containerRepository.save(c);
    }

    private void createVehicle(String plate, String municipality) {
        Vehicle v = new Vehicle();
        v.setId(UUID.randomUUID().toString());
        v.setPlateNumber(plate);
        v.setStatus(VehicleStatus.AVAILABLE);
        v.setCapacity(1000 + random.nextInt(2000)); // Random capacity 1000-3000
        v.setMunicipality(municipality);
        vehicleRepository.save(v);
    }

    private void createEmployee(String name, String municipality) {
        Employee e = new Employee();
        e.setId(UUID.randomUUID().toString());
        e.setName(name);
        e.setRole("Employee");
        e.setStatus("AVAILABLE");
        e.setMunicipality(municipality);
        employeeRepository.save(e);
    }
}
