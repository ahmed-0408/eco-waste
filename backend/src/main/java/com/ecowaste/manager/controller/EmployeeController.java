package com.ecowaste.manager.controller;

import com.ecowaste.manager.model.Employee;
import com.ecowaste.manager.repository.EmployeeRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/employees")
public class EmployeeController {

    private final EmployeeRepository repository;

    @Autowired
    public EmployeeController(EmployeeRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public List<Employee> getAll(@RequestParam(required = false) String municipality) {
        List<Employee> all = repository.findAll();
        if (municipality != null && !municipality.isEmpty()) {
            return all.stream()
                    .filter(e -> municipality.equals(e.getMunicipality()))
                    .collect(java.util.stream.Collectors.toList());
        }
        return all;
    }

    @GetMapping("/available")
    public List<Employee> getAvailable() {
        return repository.findByStatus("AVAILABLE");
    }

    @PostMapping
    public Employee create(@RequestBody Employee employee) {
        if (employee.getId() == null || employee.getId().isEmpty()) {
            employee.setId(java.util.UUID.randomUUID().toString());
        }
        return repository.save(employee);
    }

    @PutMapping("/{id}")
    public Employee update(@PathVariable String id, @RequestBody Employee employee) {
        employee.setId(id);
        return repository.save(employee);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable String id) {
        repository.deleteById(id);
    }

    @PutMapping("/{id}/password")
    public org.springframework.http.ResponseEntity<?> changePassword(@PathVariable String id,
            @RequestBody java.util.Map<String, String> payload) {
        String currentPassword = payload.get("currentPassword");
        String newPassword = payload.get("newPassword");

        if (currentPassword == null || newPassword == null) {
            return org.springframework.http.ResponseEntity.badRequest().body("Current and new passwords are required");
        }

        java.util.Optional<Employee> empOpt = repository.findById(id);
        if (empOpt.isPresent()) {
            Employee emp = empOpt.get();
            // In a real app, you'd hash passwords. Here we check plain text or handle the
            // "legacy default" logic if needed.
            // Assuming plain text for this project as per request.
            if (!currentPassword.equals(emp.getPassword()) && !("driver".equals(currentPassword)
                    && (emp.getPassword() == null || emp.getPassword().isEmpty()))) {
                return org.springframework.http.ResponseEntity.badRequest().body("Incorrect current password");
            }

            emp.setPassword(newPassword);
            repository.save(emp);
            return org.springframework.http.ResponseEntity.ok().build();
        } else {
            return org.springframework.http.ResponseEntity.notFound().build();
        }
    }
}
