'use client';

import { useEffect } from 'react';
import { CircleMarker, MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet';

const DEFAULT_CENTER = [-7.7956, 110.3695];

function CenterMap({ center }) {
	const map = useMap();
	useEffect(() => {
		map.setView(center, Math.max(map.getZoom(), 15));
	}, [center, map]);
	return null;
}

function MapClick({ onSelect }) {
	useMapEvents({
		click(event) {
			onSelect({ lat: event.latlng.lat, lon: event.latlng.lng });
		},
	});
	return null;
}

export default function LeafletMap({ latitude, longitude, onSelect }) {
	const hasCoordinates =
		latitude !== null && latitude !== undefined && latitude !== '' &&
		longitude !== null && longitude !== undefined && longitude !== '' &&
		Number.isFinite(Number(latitude)) && Number.isFinite(Number(longitude));
	const center = hasCoordinates ? [Number(latitude), Number(longitude)] : DEFAULT_CENTER;

	return (
		<MapContainer center={center} zoom={hasCoordinates ? 16 : 12} scrollWheelZoom className="h-full w-full">
			<CenterMap center={center} />
			<TileLayer
				attribution="&copy; OpenStreetMap contributors"
				url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
			/>
			<MapClick onSelect={onSelect} />
			{hasCoordinates && (
				<CircleMarker
					center={center}
					radius={9}
					pathOptions={{ color: '#ffffff', weight: 3, fillColor: '#078b59', fillOpacity: 1 }}
				/>
			)}
		</MapContainer>
	);
}
