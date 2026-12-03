"use client";

import "leaflet/dist/leaflet.css";

import { AttributionControl, MapContainer, TileLayer, ZoomControl } from "react-leaflet";

import StatesLayer, { BRAZIL_BOUNDS, FIT_OPTIONS, type StatesLayerProps } from "./StatesLayer";

// Tiles do OpenStreetMap. A política de uso exige atribuição visível e uso moderado:
// https://operations.osmfoundation.org/policies/tiles/
const OSM_TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors';

export default function LeafletMap(props: StatesLayerProps) {
  return (
    <MapContainer
      bounds={BRAZIL_BOUNDS}
      boundsOptions={FIT_OPTIONS}
      // Zoom só em níveis inteiros: com zoom fracionado os tiles são escalados e surgem frestas
      // entre eles, visíveis como linhas finas sobre o mapa esmaecido.
      zoomSnap={1}
      minZoom={3}
      maxZoom={18}
      scrollWheelZoom
      zoomControl={false}
      attributionControl={false}
      className="h-full w-full bg-map!"
    >
      <TileLayer url={OSM_TILES} attribution={OSM_ATTRIBUTION} maxZoom={19} />
      <AttributionControl position="bottomright" prefix={false} />
      <ZoomControl position="bottomright" />
      <StatesLayer {...props} />
    </MapContainer>
  );
}
