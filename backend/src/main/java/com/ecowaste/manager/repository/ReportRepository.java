package com.ecowaste.manager.repository;

import com.ecowaste.manager.model.Report;
import org.springframework.stereotype.Repository;

@Repository
public class ReportRepository extends JAXBRepositoryImpl<Report> {
    public ReportRepository() {
        super(Report.class, "data/reports.xml");
    }
}
