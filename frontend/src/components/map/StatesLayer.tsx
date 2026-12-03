"use client";

import type { Feature, FeatureCollection, Geometry } from "geojson";
import {
  divIcon,
  latLngBounds,
  type FitBoundsOptions,
  type GeoJSON as GeoJSONLayer,
  type LatLngTuple,
  type Layer,
  type LeafletMouseEvent,
  type Marker as LeafletMarker,
  type Path,
  type PathOptions,
} from "leaflet";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { GeoJSON, Marker, Tooltip, useMap } from "react-leaflet";

import type { StateGeo } from "@/lib/api";
import { HEAT_FILL_OPACITY } from "@/lib/scale";

export type StateFeature = Feature<Geometry, StateGeo>;
export type StatesGeometry = FeatureCollection<Geometry, StateGeo>;

export type StatesLayerProps = {
  states: StateGeo[];
  /** Divisas das UFs (GET /states/geometry); enquanto não chegam, só as siglas aparecem. */
  geometry: StatesGeometry | null;
  /** Cor de preenchimento da UF, ou null para só o contorno (mapa de calor desligado). */
  fillFor: (uf: string) => string | null;
  /** Sigla da UF selecionada (recebe zoom e destaque), ou null. */
  selected: string | null;
  onSelect: (uf: string) => void;
  /** Conteúdo do tooltip ao passar o mouse sobre a UF. */
  tooltipFor: (uf: string, name: string) => React.ReactNode;
};

// Limites aproximados do Brasil: enquadramento sem UF selecionada.
export const BRAZIL_BOUNDS: [LatLngTuple, LatLngTuple] = [
  [-33.75, -73.99],
  [5.27, -34.79],
];

// Espaço reservado para o título (canto superior esquerdo) e a legenda (canto inferior esquerdo).
export const FIT_OPTIONS: FitBoundsOptions = {
  paddingTopLeft: [40, 120],
  paddingBottomRight: [40, 40],
  maxZoom: 9,
};

const INK = "#191919";
const OUTLINE = "#5f5d58";

/**
 * Na visão nacional (zoom ≤ 4) RN, PB, AL e SE ficam a menos de 20px uns dos outros; as siglas
 * vão para uma coluna no oceano, a 28–30px entre si, com uma linha até o ponto real. Deslocamento
 * em pixels, calculado na projeção do zoom 4. Com zoom 5 ou mais as siglas voltam ao lugar.
 */
const CALLOUTS: Record<string, [number, number]> = {
  RN: [44, -8],
  PB: [46, 2],
  AL: [38, 3],
  SE: [41, 17],
};

const ICON_SIZE = 32;
const SVG_NS = "http://www.w3.org/2000/svg";

function labelIcon(uf: string, selected: boolean) {
  const root = document.createElement("div");
  const callout = CALLOUTS[uf];
  if (callout) {
    const [dx, dy] = callout;
    root.dataset.callout = "";
    root.style.setProperty("--dx", `${dx}px`);
    root.style.setProperty("--dy", `${dy}px`);
    const c = ICON_SIZE / 2;
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", "uf-leader");
    svg.setAttribute("width", String(ICON_SIZE));
    svg.setAttribute("height", String(ICON_SIZE));
    const line = svg.appendChild(document.createElementNS(SVG_NS, "line"));
    for (const [k, v] of [["x1", c], ["y1", c], ["x2", c + dx], ["y2", c + dy]] as const) {
      line.setAttribute(k, String(v));
    }
    const dot = svg.appendChild(document.createElementNS(SVG_NS, "circle"));
    for (const [k, v] of [["cx", c], ["cy", c], ["r", 2.5]] as const) dot.setAttribute(k, String(v));
    root.appendChild(svg);
  }
  const el = root.appendChild(document.createElement("div"));
  el.className = `uf-label${selected ? " is-selected" : ""}`;
  el.textContent = uf;
  // Área de clique de 32px centrada no ponto, maior que a etiqueta.
  return divIcon({ html: root, className: "uf-label-anchor", iconSize: [ICON_SIZE, ICON_SIZE] });
}

export default function StatesLayer({
  states,
  geometry,
  fillFor,
  selected,
  onSelect,
  tooltipFor,
}: StatesLayerProps) {
  const map = useMap();
  const markers = useRef(new Map<string, LeafletMarker>());

  // Faixa de zoom no container: o CSS reduz as etiquetas e desloca as do Nordeste na visão nacional.
  useEffect(() => {
    const container = map.getContainer();
    const update = () => {
      const zoom = map.getZoom();
      container.dataset.zoomBand = zoom <= 4 ? "far" : zoom <= 5 ? "mid" : "near";
    };
    update();
    map.on("zoomend", update);
    return () => {
      map.off("zoomend", update);
    };
  }, [map]);

  // Zoom na UF selecionada (ou volta ao Brasil): anima ao trocar a seleção; sem animação ao
  // redimensionar e para quem prefere movimento reduzido.
  const target = useMemo(() => {
    const state = states.find((s) => s.uf === selected);
    return state ? latLngBounds(state.bounds) : latLngBounds(BRAZIL_BOUNDS);
  }, [states, selected]);
  const hasMoved = useRef(false);
  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!hasMoved.current || reduceMotion) {
      map.fitBounds(target, FIT_OPTIONS);
    } else {
      map.flyToBounds(target, { ...FIT_OPTIONS, duration: 0.7 });
    }
    hasMoved.current = true;
    const fit = () => map.fitBounds(target, FIT_OPTIONS);
    map.on("resize", fit);
    return () => {
      map.off("resize", fit);
    };
  }, [map, target]);

  // ---- Polígonos: preenchimento pelo quintil (ou só contorno) e destaque da UF selecionada.
  const style = useCallback(
    (feature?: StateFeature): PathOptions => {
      const uf = feature?.properties.uf ?? "";
      const fill = fillFor(uf);
      const isSelected = uf === selected;
      return {
        color: isSelected ? INK : fill ? "#ffffff" : OUTLINE,
        weight: isSelected ? 2.5 : fill ? 1 : 1.25,
        opacity: 1,
        fillColor: fill ?? "#ffffff",
        fillOpacity: fill ? HEAT_FILL_OPACITY : 0,
      };
    },
    [fillFor, selected],
  );
  const styleRef = useRef(style);
  useEffect(() => {
    styleRef.current = style;
  }, [style]);
  const latest = useRef({ onSelect });
  useEffect(() => {
    latest.current = { onSelect };
  }, [onSelect]);

  const shapesRef = useRef<GeoJSONLayer>(null);
  useEffect(() => {
    shapesRef.current?.eachLayer((layer) => {
      const feature = (layer as Layer & { feature?: StateFeature }).feature;
      if (feature?.properties.uf === selected) (layer as Path).bringToFront();
    });
  }, [selected, geometry]);

  const onEachFeature = (feature: StateFeature, layer: Layer) => {
    const { uf } = feature.properties;
    layer.on({
      mouseover: (e: LeafletMouseEvent) => {
        e.target.setStyle({ color: INK, weight: Math.max(styleRef.current(feature).weight ?? 1, 2) });
        e.target.bringToFront();
        markers.current.get(uf)?.openTooltip();
      },
      mouseout: (e: LeafletMouseEvent) => {
        e.target.setStyle(styleRef.current(feature));
        markers.current.get(uf)?.closeTooltip();
      },
      click: () => latest.current.onSelect(uf),
    });
  };

  return (
    <>
      {geometry && (
        <GeoJSON
          ref={shapesRef}
          data={geometry}
          // Uma nova função de estilo faz o react-leaflet chamar setStyle em todas as UFs.
          style={style}
          onEachFeature={onEachFeature}
        />
      )}

      {states.map((s) => {
        const isSelected = s.uf === selected;
        return (
          <Marker
            key={`${s.uf}:${isSelected}`}
            ref={(m) => {
              if (m) markers.current.set(s.uf, m);
              else markers.current.delete(s.uf);
            }}
            position={s.center}
            icon={labelIcon(s.uf, isSelected)}
            title={s.name}
            alt={s.name}
            keyboard
            zIndexOffset={isSelected ? 1000 : 0}
            eventHandlers={{
              click: () => onSelect(s.uf),
              // O Leaflet torna o marcador focável, mas não transforma Enter/Espaço em clique.
              keydown: (e) => {
                const key = (e.originalEvent as KeyboardEvent).key;
                if (key === "Enter" || key === " ") {
                  e.originalEvent.preventDefault();
                  onSelect(s.uf);
                }
              },
            }}
          >
            <Tooltip direction="top" offset={[0, -14]} className="map-tooltip" opacity={1}>
              {tooltipFor(s.uf, s.name)}
            </Tooltip>
          </Marker>
        );
      })}
    </>
  );
}
