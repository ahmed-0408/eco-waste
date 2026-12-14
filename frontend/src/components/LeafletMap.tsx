import React from 'react';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { type WasteContainer } from '../services/api';
import { renderToStaticMarkup } from 'react-dom/server';
import ContainerPin from './ContainerPin';

interface LeafletMapProps {
    containers: WasteContainer[];
    onContainerClick: (container: WasteContainer) => void;
}

// Component to handle map bounds
const MapBounds: React.FC<{ containers: WasteContainer[] }> = ({ containers }) => {
    const map = useMap();

    React.useEffect(() => {
        if (containers.length > 0) {
            const bounds = L.latLngBounds(containers.map(c => [c.latitude, c.longitude]));
            map.fitBounds(bounds, { padding: [50, 50] });
        }
    }, [containers, map]);

    return null;
};

const LeafletMap: React.FC<LeafletMapProps> = ({ containers, onContainerClick }) => {
    // Default center (Tunis)
    const defaultCenter: [number, number] = [36.8065, 10.1815];

    const createCustomIcon = (container: WasteContainer) => {
        const html = renderToStaticMarkup(<ContainerPin container={container} />);
        return L.divIcon({
            html: html,
            className: 'custom-leaflet-icon', // We'll need to ensure this doesn't override internal styles too much
            iconSize: [32, 40],
            iconAnchor: [16, 40],
            popupAnchor: [0, -40]
        });
    };

    return (
        <MapContainer
            center={defaultCenter}
            zoom={13}
            style={{ height: '100%', width: '100%' }}
        >
            <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {containers.map(container => (
                <Marker
                    key={container.id}
                    position={[Number(container.latitude), Number(container.longitude)]}
                    icon={createCustomIcon(container)}
                    eventHandlers={{
                        click: () => onContainerClick(container),
                    }}
                />
            ))}
            <MapBounds containers={containers} />
        </MapContainer>
    );
};

export default LeafletMap;
