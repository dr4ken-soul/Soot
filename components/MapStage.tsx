'use client';

import { useEffect, useRef, useState } from 'react';
import type { Map as MlMap, GeoJSONSource, StyleSpecification } from 'maplibre-gl';
import { IconAlert } from './icons';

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
const STYLE_URL = 'https://tiles.openfreemap.org/styles/dark';
const STYLE_TIMEOUT = 8_000;

function radiusExpr(minVolume: number, maxVolume: number) {
  return [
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
  ];
}

// Bundled Natural Earth outline, used only when the basemap style fails.
function fallbackStyle(): StyleSpecification {
  return {
    version: 8,
    sources: {
      outline: { type: 'geojson', data: '/fallback/outline.json' },
    },
    layers: [
      { id: 'fallback-bg', type: 'background', paint: { 'background-color': '#0E1110' } },
      {
        id: 'fallback-land',
        type: 'fill',
        source: 'outline',
        paint: { 'fill-color': '#1A1F1D', 'fill-opacity': 1 },
      },
      {
        id: 'fallback-border',
        type: 'line',
        source: 'outline',
        paint: { 'line-color': '#3A423E', 'line-width': 0.5 },
      },
    ],
  };
}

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
  const seenLoad = useRef(false);
  const [basemapFailed, setBasemapFailed] = useState(false);
  const [styleEpoch, setStyleEpoch] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let map: MlMap | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    seenLoad.current = false;

    const applyFallback = (m: MlMap) => {
      if (cancelled) return;
      setBasemapFailed(true);
      try {
        m.setStyle(fallbackStyle());
      } catch {
        /* ignore */
      }
    };

    const armTimer = (m: MlMap) => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        if (!seenLoad.current) applyFallback(m);
      }, STYLE_TIMEOUT);
    };

    const wireLayers = (m: MlMap) => {
      if (!m.getSource('sites')) {
        m.addSource('sites', {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: [] },
          promoteId: 'id',
        });
      }
      if (!m.getLayer('flare-points')) {
        m.addLayer({
          id: 'flare-points',
          type: 'circle',
          source: 'sites',
          paint: {
            'circle-color': '#FF7A1A',
            'circle-radius': radiusExpr(minVolume, maxVolume) as never,
            'circle-stroke-width': 1,
            'circle-stroke-color': '#0E1110',
            'circle-opacity': 1,
          },
        });
      }
      const flagged = m as unknown as { __sootWired?: boolean };
      if (!flagged.__sootWired) {
        flagged.__sootWired = true;
        m.on('click', 'flare-points', (e) => {
          const f = e.features && e.features[0];
          if (!f) return;
          const id = String(f.id ?? f.properties?.id ?? '');
          if (id) onSelectRef.current(id);
        });
        m.on('mouseenter', 'flare-points', () => {
          m.getCanvas().style.cursor = 'pointer';
        });
        m.on('mouseleave', 'flare-points', () => {
          m.getCanvas().style.cursor = '';
        });
        m.on('moveend', () => {
          const c = m.getCenter();
          onViewRef.current({ lng: c.lng, lat: c.lat, zoom: m.getZoom() });
        });
      }
      window.dispatchEvent(new Event('soot-map-ready'));
    };

    (async () => {
      const maplibre = await import('maplibre-gl');
      await import('maplibre-gl/dist/maplibre-gl.css');
      if (cancelled || !holder.current) return;
      const v = initialRef.current ?? WORLD;
      map = new maplibre.Map({
        container: holder.current,
        style: STYLE_URL,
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
      const m = map;
      armTimer(m);

      m.on('error', (e) => {
        if (seenLoad.current) return;
        const msg = String((e as unknown as { error?: { message?: string } })?.error?.message ?? '');
        if (/style|tile|sprite|glyph|fetch|network|Failed/i.test(msg)) applyFallback(m);
      });

      m.on('style.load', () => {
        seenLoad.current = true;
        if (timer) clearTimeout(timer);
        wireLayers(m);
        setStyleEpoch((n) => n + 1);
      });

      m.once('load', () => {
        controlsRef.current = {
          zoomIn: () => m.zoomIn(),
          zoomOut: () => m.zoomOut(),
          reset: () => m.flyTo({ center: [WORLD.lng, WORLD.lat], zoom: WORLD.zoom, duration: 600 }),
        };
      });
    })();

    // Retry the real basemap when the connection returns.
    const onOnline = () => {
      const m = mapRef.current;
      if (!m) return;
      seenLoad.current = false;
      try {
        m.setStyle(STYLE_URL);
        setBasemapFailed(false);
        armTimer(m);
      } catch {
        /* ignore */
      }
    };
    window.addEventListener('online', onOnline);

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      window.removeEventListener('online', onOnline);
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

  // Push sites into the source whenever the year changes or the style swaps.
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
    if (map && map.getSource('sites')) apply();
    window.addEventListener('soot-map-ready', apply);
    return () => window.removeEventListener('soot-map-ready', apply);
  }, [sites, year, styleEpoch]);

  // Selected state and camera.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    try {
      for (const s of sites) {
        map.setFeatureState({ source: 'sites', id: s.id }, { selected: s.id === selectedId });
      }
      if (selectedId && map.getLayer('flare-points')) {
        map.setPaintProperty('flare-points', 'circle-radius', radiusExpr(minVolume, maxVolume) as never);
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
  }, [selectedId, sites, minVolume, maxVolume, styleEpoch]);

  return (
    <div className="relative h-full w-full">
      <div ref={holder} className="h-full w-full" aria-label="Map of flare sites" role="application" />
      {basemapFailed ? (
        <p
          role="status"
          className="pointer-events-none absolute left-1/2 top-3 z-10 flex -translate-x-1/2 items-center gap-2 rounded-sm bg-ground-raised/95 px-3 py-2 font-body text-xs text-ink-dark"
        >
          <IconAlert className="h-4 w-4 text-warn" />
          The basemap could not load. Flare points are still shown.
        </p>
      ) : null}
    </div>
  );
}
