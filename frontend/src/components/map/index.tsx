"use client";

import dynamic from "next/dynamic";

// O Leaflet acessa `window`, então o mapa só pode ser renderizado no cliente.
const LeafletMap = dynamic(() => import("./LeafletMap"), {
  ssr: false,
  loading: () => <div className="h-full w-full bg-map" />,
});

export default LeafletMap;
