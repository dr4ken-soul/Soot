'use client';

import { useEffect, useRef } from 'react';
import type { Map as MlMap, GeoJSONSource } from 'maplibre-gl';

export type MapSite = {
  id: string;
  name: string;
  country: string;
  lat: number;
  lng: number;
  volume: number;
};

type Props = {
  sites: MapSite[];
  selectedId: string | null;
  year: number;
  minVolume: number;
  maxVolume: number;
  onSelect: (id: string) => void;
  onViewChange: (view: { lng: number; lat: number; zoom: number }) => void;
  initialView: { lng: number; lat: number; zoom: number } | null;
  controlsRef: React.MutableRefObject<{
    zoomIn: () => void;
    zoomOut: () => void;
    reset: () => void;
  } | null>;
};

const WORLD = { lng: 10, lat: 18, zoom: 1.5 };

export default function MapStage({
  sites,
  selectedId,
  year,
  minVolume,
  maxVolume,
  onSelect,
  onViewChange,
  initialView,
  controlsRef,
}: Props) {
  const holder = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const onViewRef = useRef(onViewChange);
  onViewRef.current = onViewChange;
  const initialRef = useRef(initialView);

  useEffect(() => {
    let cancelled = false;
    let map: MlMap | null = null;
    (async () => {
      const maplibre = await import('maplibre-gl');
      await import('maplibre-gl/dist/maplibre-gl.css');
      if (cancelled || !holder.current) return;
      const v = initialRef.current ?? WORLD;
      map = new maplibre.Map({
        container: holder.current,
        style: 'https://tiles.openfreemap.org/styles/dark',
        center: [v.lng, v.lat],
        zoom: v.zoom,
        attributionControl: false,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
      });
      map.touchZoomRotate.disableRotation();
      map.addControl(
        new maplibre.AttributionControl({
          compact: false,
          customAttribution: 'OpenFreeMap © OpenMapTiles Data from OpenStreetMap.',
        }),
      );
      mapRef.current = map;

      map.on('load', () => {
        if (!map) return;
        map.addSource('sites', {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: [] },
          promoteId: 'id',
        });
        map.addLayer({
          id: 'flare-points',
          type: 'circle',
          source: 'sites',
          paint: {
            'circle-color': '#FF7A1A',
            'circle-radius': [
              'interpolate',
              ['linear'],
              ['log10', ['max', ['get', 'volume'], 1e-9]],
              Math.log10(Math.max(minVolume, 1e-9)),
              4,
              Math.log10(Math.max(maxVolume, 1e-9)),
              16,
            ],
            'circle-stroke-width': 1,
            'circle-stroke-color': '#0E1110',
            'circle-opacity': 0,
          },
        });
        map.setPaintProperty('flare-points', 'circle-opacity', 1);

        map.on('click', 'flare-points', (e) => {
          const f = e.features && e.features[0];
          if (!f) return;
          const id = String(f.id ?? f.properties?.id ?? '');
          if (id) onSelectRef.current(id);
        });
        map.on('mouseenter', 'flare-points', () => {
          if (map) map.getCanvas().style.cursor = 'pointer';
        });
        map.on('mouseleave', 'flare-points', () => {
          if (map) map.getCanvas().style.cursor = '';
        });
        map.on('moveend', () => {
          if (!map) return;
          const c = map.getCenter();
          onViewRef.current({ lng: c.lng, lat: c.lat, zoom: map.getZoom() });
        });

        controlsRef.current = {
          zoomIn: () => map?.zoomIn(),
          zoomOut: () => map?.zoomOut(),
          reset: () => map?.flyTo({ center: [WORLD.lng, WORLD.lat], zoom: WORLD.zoom, duration: 600 }),
        };
        // Prime the source after the layer exists.
        window.dispatchEvent(new Event('soot-map-ready'));
      });
    })();

    return () => {
      cancelled = true;
      controlsRef.current = null;
      try {
        map?.remove();
      } catch {
        /* ignore */
      }
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Push sites into the source whenever the year changes.
  useEffect(() => {
    const apply = () => {
      const map = mapRef.current;
      if (!map) return;
      const src = map.getSource('sites') as GeoJSONSource | undefined;
      if (!src) return;
      const features = sites.map((s) => ({
        type: 'Feature' as const,
        id: s.id,
        properties: { id: s.id, name: s.name, volume: s.volume },
        geometry: { type: 'Point' as const, coordinates: [s.lng, s.lat] },
      }));
      src.setData({ type: 'FeatureCollection', features });
    };
    const map = mapRef.current;
    if (map && map.isStyleLoaded() && map.getSource('sites')) apply();
    else window.addEventListener('soot-map-ready', apply, { once: true });
    return () => window.removeEventListener('soot-map-ready', apply);
  }, [sites, year]);

  // Selected state and camera.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    try {
      for (const s of sites) {
        map.setFeatureState({ source: 'sites', id: s.id }, { selected: s.id === selectedId });
      }
      if (selectedId && map.getLayer('flare-points')) {
        map.setPaintProperty('flare-points', 'circle-radius', [
          'case',
          ['boolean', ['feature-state', 'selected'], false],
          [
            'interpolate',
            ['linear'],
            ['log10', ['max', ['get', 'volume'], 1e-9]],
            Math.log10(Math.max(minVolume, 1e-9)),
            6,
            Math.log10(Math.max(maxVolume, 1e-9)),
            18,
          ],
          [
            'interpolate',
            ['linear'],
            ['log10', ['max', ['get', 'volume'], 1e-9]],
            Math.log10(Math.max(minVolume, 1e-9)),
            4,
            Math.log10(Math.max(maxVolume, 1e-9)),
            16,
          ],
        ]);
        map.setPaintProperty('flare-points', 'circle-stroke-width', [
          'case',
          ['boolean', ['feature-state', 'selected'], false],
          2,
          1,
        ]);
        map.setPaintProperty('flare-points', 'circle-stroke-color', [
          'case',
          ['boolean', ['feature-state', 'selected'], false],
          '#E8ECE9',
          '#0E1110',
        ]);
      }
      const target = selectedId ? sites.find((s) => s.id === selectedId) : null;
      const reduce =
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (target) {
        map.flyTo({
          center: [target.lng, target.lat],
          zoom: 5,
          duration: reduce ? 0 : 600,
          essential: true,
        });
      }
    } catch {
      /* style not ready yet */
    }
  }, [selectedId, sites, minVolume, maxVolume]);

  return <div ref={holder} className="h-full w-full" aria-label="Map of flare sites" role="application" />;
}
