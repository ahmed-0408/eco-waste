package com.ecowaste.manager.repository;

import com.ecowaste.manager.model.Route;
import org.springframework.stereotype.Component;

@Component
public class RouteRepository extends JAXBRepositoryImpl<Route> {
    public RouteRepository() {
        super(Route.class, "data/routes.xml");
    }
}
