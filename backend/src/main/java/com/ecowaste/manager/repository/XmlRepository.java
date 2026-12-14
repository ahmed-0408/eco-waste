package com.ecowaste.manager.repository;

import java.util.List;
import java.util.Optional;

public interface XmlRepository<T> {
    List<T> findAll();

    Optional<T> findById(String id);

    T save(T entity);

    void saveAll(List<T> entities);

    void deleteById(String id);

    void deleteAll();
}
