# EcoWaste Manager: a digital twin for municipal waste collection

EcoWaste Manager is a web platform that helps a municipality run its garbage collection from live data instead of fixed schedules.
Every waste container has a capacity and a **fill rate** (litres per hour). A time simulation fills the containers, the platform plans collection routes that start with the fullest bins, and trucks are tracked on a map as they work through their stops.

It serves three kinds of users:

| Role | What they can do |
|------|------------------|
| **Manager** | Dashboard and statistics, containers, fleet, employees, route optimization, live map, calendar history, citizen reports, import/export, municipality settings |
| **Driver** | See the assigned route, follow the stops, mark containers as collected, view past routes |
| **Citizen** | Report a full or damaged container, follow their reports, community page |

## Why it is a digital twin

The application keeps a virtual copy of the city's collection system (containers, trucks, crews, routes) and makes it evolve over simulated time:

- **State:** every container has a position, waste type, capacity, current fill level and fill rate.
- **Simulation:** a simulated clock runs at an adjustable speed (1 real second = N simulated minutes). On every tick each container grows by `fillRate × minutes / 60` litres, expressed as a percentage of its capacity, and scheduled routes start, progress and finish.
- **Decision:** the optimizer reads the twin's current state to choose which containers to collect, and in what order.
- **Feedback:** collections and citizen reports update the twin, which changes the next decisions.

In a real deployment the simulated fill levels would come from IoT fill sensors in the bins. The rest of the system would stay the same.

## Architecture

```mermaid
flowchart LR
    subgraph Frontend["Frontend: React 19 + TypeScript + Vite"]
        M[Manager views]
        D[Driver views]
        C[Citizen portal]
        T[TimeSimulator<br/>polls /simulation/tick]
        MAP[Leaflet / Google Maps]
    end

    subgraph Backend["Backend: Spring Boot 3.2, Java 21"]
        API[REST controllers<br/>/api/*]
        SIM[SimulationService<br/>clock, fill levels, route progress]
        OPT[OptimizationService<br/>greedy route builder]
        REC[RouteRecommendationService]
        STAT[StatisticsService]
        REPO[XML repositories<br/>JAXB + XSD validation]
    end

    DATA[(backend/data/*.xml)]

    M & D & C & T --> API
    API --> SIM & OPT & REC & STAT
    SIM & OPT & REC & STAT --> REPO
    REPO <--> DATA
```

### How a route is optimized

`OptimizationService.createOptimizedRoute(vehicleId)`:

1. Takes the containers in the truck's municipality that are **more than 50% full**, sorted from fullest to emptiest.
2. Starts at the municipality's depot and adds containers greedily while the truck's remaining capacity allows it.
3. Computes the distance between consecutive stops and estimates each arrival time from the current simulated time (2 minutes per km at city speed, plus 5 minutes per pickup).
4. Saves the route, which the simulation then plays out and the driver can follow.

### Data storage

Data is stored as XML files in `backend/data/` and is read and written through JAXB. The schema in `backend/src/main/resources/xsd/ecowaste.xsd` validates it. There is one XML repository per entity (containers, vehicles, routes, employees, reports, admins, municipality settings). Import and export are available as XML through `/api/data`.

## Tech stack

- **Backend:** Java 21, Spring Boot 3.2 (Web), JAXB, Maven
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, React Router, Leaflet / React-Leaflet, Google Maps (optional), Recharts, Framer Motion
- **Other:** English and French interface, light and dark theme

## Run it locally

Requirements: **Java 21**, **Maven 3.9+**, **Node.js 20.19+**.

### 1. Backend (port 8080)

```bash
cd backend
mvn spring-boot:run
```

### 2. Frontend (port 5173)

```bash
cd frontend
cp .env.example .env      # optional: add VITE_GOOGLE_API_KEY for Google Maps; Leaflet works without it
npm install
npm run dev
```

Open http://localhost:5173. Vite forwards `/api` calls to the backend on `localhost:8080`.

### Demo accounts

These accounts are for local demos only. There is no real authentication.

| Role | Username | Password |
|------|----------|----------|
| Manager | `manager` | `admin` |
| Citizen | `citizen` | `citizen` |
| Driver | any employee from the Employees page | `driver` (default) |

### Try the simulation

1. Log in as the manager and open the **Dashboard** or the **Live Map**.
2. Start the clock in the time simulator and increase the speed.
3. Watch container fill levels rise on the map, then go to **Routes** and generate an optimized route for an available truck.
4. Log in as a driver to follow that route.

## Main API endpoints

| Area | Endpoints |
|------|-----------|
| Simulation | `POST /api/simulation/start`, `/stop`, `/reset`, `/reset-data`, `/tick` |
| Containers | `GET/POST /api/containers`, `POST /api/containers/{id}/report`, `POST /api/containers/{id}/collect` |
| Routes | `GET/POST /api/routes`, `POST /api/routes/optimize/{vehicleId}`, `POST /api/routes/manual`, `POST /api/routes/recommend`, `GET /api/routes/stats` |
| Fleet and staff | `/api/vehicles`, `/api/employees` |
| Citizens | `GET/POST /api/reports` |
| Settings | `/api/settings/municipality` |
| Import/export | `GET /api/data/export/{type}`, `POST /api/data/import/{type}` |

## Project structure

```
eco-waste/
├── backend/
│   ├── data/                      # XML data files (the twin's state)
│   ├── pom.xml
│   └── src/main/java/com/ecowaste/manager/
│       ├── controller/            # REST API
│       ├── service/               # simulation, optimization, recommendations, statistics
│       ├── repository/            # JAXB XML repositories
│       ├── model/                 # containers, vehicles, routes, employees, reports
│       └── config/                # CORS, seed data
└── frontend/
    └── src/
        ├── pages/                 # manager, driver and citizen pages
        ├── components/            # map, charts, simulator controls, layouts
        ├── services/api.ts        # typed API client
        └── i18n/, contexts/       # translations, theme
```

## Ideas for next steps

- Replace the simulated fill levels with real IoT sensor data (for example ESP32 + ultrasonic sensor over MQTT).
- Predict when each bin will be full from its history instead of using a fixed fill rate.
- Use a vehicle routing solver (for example Google OR-Tools) instead of the greedy builder.
- Add real authentication and a database.

## Author

Ahmed Gargouri, [GitHub @ahmed-0408](https://github.com/ahmed-0408)
