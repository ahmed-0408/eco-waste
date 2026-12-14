import axios from 'axios';

const API_URL = '/api';

export interface ImportResult {
    added: number;
    updated: number;
    skipped: number;
    total: number;
}

// axios.defaults.baseURL = 'http://localhost:8080'; // Handled by Vite proxy

export interface Admin {
    id: string;
    username: string;
    municipality: string;
    email?: string;
}

export interface WasteContainer {
    id: string;
    latitude: number;
    longitude: number;
    type: 'ORGANIC' | 'PLASTIC' | 'GLASS' | 'GENERAL';
    fillLevel: number;
    fillRate?: number;
    capacity: number;
    lastCollection: string;
    municipality?: string;
}

export interface Employee {
    id: string;
    name: string;
    role: string;
    status: string;
    municipality?: string;
}

export interface Vehicle {
    id: string;
    plateNumber: string;
    status: string;
    capacity: number;
    co2EmissionRate: number; // kg CO2 per hour
    municipality?: string;
}

export interface RouteStop {
    containerId: string;
    latitude: number;
    longitude: number;
    estimatedArrival: string;
    actualArrival?: string;
    completed: boolean;
}

export interface Route {
    id: string;
    assignedVehicleId: string;
    assignedEmployeeIds: string[];
    containerIds: string[];
    co2Saved: number;
    co2Emitted: number; // CO2 emitted during this route
    status: string; // PLANNED, SCHEDULED, ACTIVE, COMPLETED, CANCELLED
    startTime: string;
    scheduledStartTime?: string; // Optional - when the route should start
    completedTime?: string;
    estimatedDuration: number;
    currentStopIndex: number;
    routeStops?: RouteStop[];
}

export interface RouteRecommendation {
    routes: Route[];
    strategy: string;
    totalContainers: number;
    estimatedCO2: number;
    vehiclesNeeded: number;
    message?: string;
}

export interface MunicipalitySettings {
    municipalityName?: string;
    centerLatitude: number;
    centerLongitude: number;
    radiusKm: number;
}

export interface Report {
    id: string;
    type: 'NEW_CONTAINER' | 'CONTAINER_ISSUE' | 'VEHICLE_ISSUE';
    status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'RESOLVED';
    description?: string;
    timestamp: string;
    latitude?: number;
    longitude?: number;
    targetId?: string;
    suggestedType?: string;
}

export const api = {
    containers: {
        getAll: (municipality?: string) => axios.get<WasteContainer[]>(`${API_URL}/containers`, { params: { municipality } }),
        getById: (id: string) => axios.get<WasteContainer>(`${API_URL}/containers/${id}`),
        create: (container: Omit<WasteContainer, 'id'>) => axios.post<WasteContainer>(`${API_URL}/containers`, container),
        update: (id: string, container: Partial<WasteContainer>) => axios.put<WasteContainer>(`${API_URL}/containers/${id}`, container),
        delete: (id: string) => axios.delete(`${API_URL}/containers/${id}`),
        report: (id: string) => axios.post(`${API_URL}/containers/${id}/report`),
    },
    employees: {
        getAll: (municipality?: string) => axios.get<Employee[]>(`${API_URL}/employees`, { params: { municipality } }),
        getById: (id: string) => axios.get<Employee>(`${API_URL}/employees/${id}`),
        create: (employee: Omit<Employee, 'id'>) => axios.post<Employee>(`${API_URL}/employees`, employee),
        update: (id: string, employee: Partial<Employee>) => axios.put<Employee>(`${API_URL}/employees/${id}`, employee),
        delete: (id: string) => axios.delete(`${API_URL}/employees/${id}`),
    },
    vehicles: {
        getAll: (municipality?: string) => axios.get<Vehicle[]>(`${API_URL}/vehicles`, { params: { municipality } }),
        getById: (id: string) => axios.get<Vehicle>(`${API_URL}/vehicles/${id}`),
        create: (vehicle: Omit<Vehicle, 'id'>) => axios.post<Vehicle>(`${API_URL}/vehicles`, vehicle),
        update: (id: string, vehicle: Partial<Vehicle>) => axios.put<Vehicle>(`${API_URL}/vehicles/${id}`, vehicle),
        delete: (id: string) => axios.delete(`${API_URL}/vehicles/${id}`),
    },
    routes: {
        getAll: (municipality?: string) => axios.get<Route[]>(`${API_URL}/routes`, { params: { municipality } }),
        create: (route: Route) => axios.post<Route>(`${API_URL}/routes`, route),
        createManual: (data: any) => axios.post<Route>(`${API_URL}/routes/manual`, data),
        optimize: (vehicleId: string) => axios.post<Route>(`${API_URL}/routes/optimize/${vehicleId}`),
        getStats: () => axios.get(`${API_URL}/routes/stats`),
        resetSimulation: () => axios.post(`${API_URL}/routes/reset`),
        recommend: (municipality?: string) => axios.post<{
            routes: Route[];
            strategy: string;
            totalContainers: number;
            estimatedCO2: number;
            vehiclesNeeded: number;
            message?: string;
        }>(`${API_URL}/routes/recommend`, null, { params: { municipality } }),
        delete: (id: string) => axios.delete(`${API_URL}/routes/${id}`),
    },
    simulation: {
        start: () => axios.post(`${API_URL}/simulation/start`),
        stop: () => axios.post(`${API_URL}/simulation/stop`),
        getStatus: () => axios.get(`${API_URL}/simulation/status`),
        setSpeed: (speed: number) => axios.post(`${API_URL}/simulation/speed?speed=${speed}`),
        reset: () => axios.post(`${API_URL}/simulation/reset`),
        resetData: () => axios.post(`${API_URL}/simulation/reset-data`),
        tick: () => axios.post(`${API_URL}/simulation/tick`),
        startRoute: (routeId: string) => axios.post(`${API_URL}/simulation/routes/${routeId}/start`),
    },
    reports: {
        getAll: (municipality?: string) => axios.get<Report[]>(`${API_URL}/reports`, { params: { municipality } }),
        create: (report: Omit<Report, 'id' | 'timestamp' | 'status'>) => axios.post<Report>(`${API_URL}/reports`, report),
        updateStatus: (id: string, status: string) => axios.put<Report>(`${API_URL}/reports/${id}/status`, status, { headers: { 'Content-Type': 'text/plain' } }),
    },
    importExport: {
        import: (type: string, file: File) => {
            const formData = new FormData();
            formData.append('file', file);
            return axios.post(`${API_URL}/data/import/${type}`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
        },
        export: (type: string) => axios.get(`${API_URL}/data/export/${type}`, { responseType: 'blob' }),
    },
    // Legacy support for older components
    data: {
        import: (type: string, file: File) => {
            const formData = new FormData();
            formData.append('file', file);
            return axios.post(`${API_URL}/data/import/${type}`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
        },
        export: (type: string) => axios.get(`${API_URL}/data/export/${type}`, { responseType: 'blob' }),
        exportSelected: (type: string, ids: string[]) => axios.post(`${API_URL}/data/export/${type}/selected`, ids, { responseType: 'blob' }),
        exportReport: () => axios.get(`${API_URL}/data/export/report`, { responseType: 'blob' }),
    },
    settings: {
        getMunicipality: (municipality?: string) => axios.get<MunicipalitySettings>('/api/settings/municipality', { params: { municipality } }),
        updateMunicipality: (data: MunicipalitySettings) => axios.put<MunicipalitySettings>('/api/settings/municipality', data),
        calculateMinimumArea: (municipality?: string) => axios.post<MunicipalitySettings>('/api/settings/municipality/calculate-minimum', {}, { params: { municipality } }),
        getMinimumRadius: (municipality?: string) => axios.get<number>('/api/settings/municipality/minimum-radius', { params: { municipality } }),
        validateLocation: (lat: number, lng: number, municipality?: string) => axios.get<boolean>(`/api/settings/municipality/validate-location`, { params: { latitude: lat, longitude: lng, municipality } }),
    },
    admins: {
        getAll: () => axios.get<Admin[]>('/api/admins'),
        login: (credentials: { username: string, password: string }) => axios.post<Admin>('/api/admins/login', credentials),
        changePassword: (id: string, data: { currentPassword: string, newPassword: string }) => axios.put(`/api/admins/${id}/password`, data),
        changeEmployeePassword: (id: string, data: { currentPassword: string, newPassword: string }) => axios.put(`/api/employees/${id}/password`, data),
    }
};
