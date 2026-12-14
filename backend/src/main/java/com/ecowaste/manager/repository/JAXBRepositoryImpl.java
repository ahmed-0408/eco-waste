package com.ecowaste.manager.repository;

import jakarta.xml.bind.JAXBContext;
import jakarta.xml.bind.JAXBException;
import jakarta.xml.bind.Marshaller;
import jakarta.xml.bind.Unmarshaller;
import jakarta.xml.bind.annotation.XmlAccessType;
import jakarta.xml.bind.annotation.XmlAccessorType;
import jakarta.xml.bind.annotation.XmlAnyElement;
import jakarta.xml.bind.annotation.XmlRootElement;
import java.io.File;
import java.lang.reflect.Field;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

public abstract class JAXBRepositoryImpl<T> implements XmlRepository<T> {

    private final File file;
    private final JAXBContext context;

    public JAXBRepositoryImpl(Class<T> type, String filePath) {
        this.file = new File(filePath);
        try {
            this.context = JAXBContext.newInstance(Wrapper.class, type);
            if (!file.exists()) {
                file.getParentFile().mkdirs();
                saveAll(new ArrayList<>());
            }
        } catch (JAXBException e) {
            throw new RuntimeException("Failed to initialize JAXB context", e);
        }
    }

    @Override
    public synchronized List<T> findAll() {
        try {
            if (!file.exists() || file.length() == 0) {
                return new ArrayList<>();
            }
            Unmarshaller unmarshaller = context.createUnmarshaller();
            @SuppressWarnings("unchecked")
            Wrapper<T> wrapper = (Wrapper<T>) unmarshaller.unmarshal(file);
            return wrapper.getItems() != null ? wrapper.getItems() : new ArrayList<>();
        } catch (JAXBException e) {
            throw new RuntimeException("Failed to read XML file", e);
        }
    }

    @Override
    public synchronized Optional<T> findById(String id) {
        return findAll().stream()
                .filter(item -> getId(item).equals(id))
                .findFirst();
    }

    @Override
    public synchronized T save(T entity) {
        List<T> all = findAll();
        String id = getId(entity);

        if (id == null || id.trim().isEmpty()) {
            id = java.util.UUID.randomUUID().toString();
            setId(entity, id);
        }

        String finalId = id;
        // Remove existing if present (update)
        List<T> updated = all.stream()
                .filter(item -> {
                    String itemId = getId(item);
                    return itemId != null && !itemId.equals(finalId);
                })
                .collect(Collectors.toList());

        updated.add(entity);
        saveAll(updated);
        return entity;
    }

    private void setId(T entity, String id) {
        try {
            Field idField = entity.getClass().getDeclaredField("id");
            idField.setAccessible(true);
            idField.set(entity, id);
        } catch (Exception e) {
            throw new RuntimeException("Could not set id on entity", e);
        }
    }

    @Override
    public synchronized void deleteById(String id) {
        List<T> all = findAll();
        List<T> updated = all.stream()
                .filter(item -> !getId(item).equals(id))
                .collect(Collectors.toList());
        saveAll(updated);
    }

    @Override
    public synchronized void deleteAll() {
        saveAll(new ArrayList<>());
    }

    @Override
    public synchronized void saveAll(List<T> items) {
        try {
            Marshaller marshaller = context.createMarshaller();
            marshaller.setProperty(Marshaller.JAXB_FORMATTED_OUTPUT, true);
            Wrapper<T> wrapper = new Wrapper<>(items);
            marshaller.marshal(wrapper, file);
        } catch (JAXBException e) {
            throw new RuntimeException("Failed to write XML file", e);
        }
    }

    private String getId(T entity) {
        try {
            Field idField = entity.getClass().getDeclaredField("id");
            idField.setAccessible(true);
            return (String) idField.get(entity);
        } catch (Exception e) {
            throw new RuntimeException("Entity must have an 'id' field", e);
        }
    }

    @XmlRootElement(name = "data", namespace = "http://ecowaste.manager/schema")
    @XmlAccessorType(XmlAccessType.FIELD)
    public static class Wrapper<T> {
        @XmlAnyElement(lax = true)
        private List<T> items;

        public Wrapper() {
        }

        public Wrapper(List<T> items) {
            this.items = items;
        }

        public List<T> getItems() {
            return items;
        }

        public void setItems(List<T> items) {
            this.items = items;
        }
    }
}
