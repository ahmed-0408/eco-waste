package com.ecowaste.manager.repository;

import com.ecowaste.manager.model.Employee;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.stream.Collectors;

@Repository
public class EmployeeRepository extends JAXBRepositoryImpl<Employee> {

    public EmployeeRepository() {
        super(Employee.class, "data/employees.xml");
        // Add some initial data if empty
        if (findAll().isEmpty()) {
            save(createEmployee("John Doe", "DRIVER", "Tunis"));
            save(createEmployee("Jane Smith", "COLLECTOR", "Tunis"));
            save(createEmployee("Bob Johnson", "COLLECTOR", "Tunis"));
            save(createEmployee("Alice Brown", "DRIVER", "Tunis"));
            save(createEmployee("Mike Wilson", "COLLECTOR", "Tunis"));
        }
    }

    private Employee createEmployee(String name, String role, String municipality) {
        Employee e = new Employee(name, role);
        e.setMunicipality(municipality);
        return e;
    }

    @Override
    public synchronized java.util.List<Employee> findAll() {
        java.util.List<Employee> items = super.findAll();
        boolean changed = false;
        for (Employee item : items) {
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

    // findAll, findById, save, deleteById are already implemented by
    // JAXBRepositoryImpl

    public List<Employee> findByStatus(String status) {
        return findAll().stream()
                .filter(e -> e.getStatus().equals(status))
                .collect(Collectors.toList());
    }
}
