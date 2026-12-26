'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Map as MlMap, GeoJSONSource, StyleSpecification } from 'maplibre-gl';
import { IconAlert } from './icons';

export type MapSite = {
  id: string;
  name: string;
  country: string;
  countryName?: string;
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
  pinMode?: boolean;
  pin?: { lat: number; lng: number } | null;
  onPin?: (lat: number, lng: number) => void;
  controlsRef: React.MutableRefObject<{
    zoomIn: () => void;
    zoomOut: () => void;
    reset: () => void;
  } | null>;
};

const WORLD = { lng: 10, lat: 18, zoom: 1.5 };

/**
 * Reads the design tokens from the document, so the map's paint values come
 * from the same place as every other colour and no hex sits in this component.
 * @returns {Record<string, string>} The token values the map layers need.
 */
function mapColours() {
  const read = (name: string, fallback: string) => {
    if (typeof window === 'undefined') return fallback;
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  };
  return {
    flare: read('--color-flare', 'orangered'),
    ground: read('--color-ground', 'black'),
    groundRaised: read('--color-ground-raised', 'black'),
    inkDark: read('--color-ink-dark', 'white'),
    lineDark: read('--color-line-dark', 'grey'),
  };
}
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

/**
 * The bundled Natural Earth outline, drawn only when the basemap style fails.
 * @returns {StyleSpecification} A minimal style with land and borders.
 */
function fallbackStyle(): StyleSpecification {
  const c = mapColours();
  return {
    version: 8,
    sources: {
      outline: { type: 'geojson', data: '/fallback/outline.json' },
    },
    layers: [
      { id: 'fallback-bg', type: 'background', paint: { 'background-color': c.ground } },
      {
        id: 'fallback-land',
        type: 'fill',
        source: 'outline',
        paint: { 'fill-color': c.groundRaised, 'fill-opacity': 1 },
      },
      {
        id: 'fallback-border',
        type: 'line',
        source: 'outline',
        paint: { 'line-color': c.lineDark, 'line-width': 0.5 },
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
  pinMode = false,
  pin = null,
  onPin,
}: Props) {
  const holder = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const onViewRef = useRef(onViewChange);
  onViewRef.current = onViewChange;
  const pinModeRef = useRef(pinMode);
  pinModeRef.current = pinMode;
  const onPinRef = useRef(onPin);
  onPinRef.current = onPin;
  const initialRef = useRef(initialView);
  const seenLoad = useRef(false);
  const revealed = useRef(false);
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

    const colours = mapColours();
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
            'circle-color': colours.flare,
            'circle-radius': radiusExpr(minVolume, maxVolume) as never,
            'circle-stroke-width': 1,
            'circle-stroke-color': colours.ground,
            'circle-opacity': 1,
          },
        });
      }
      if (!m.getSource('report-pin')) {
        m.addSource('report-pin', {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: [] },
        });
      }
      if (!m.getLayer('report-pin-point')) {
        m.addLayer({
          id: 'report-pin-point',
          type: 'circle',
          source: 'report-pin',
          paint: {
            'circle-color': colours.inkDark,
            'circle-radius': 8,
            'circle-stroke-width': 3,
            'circle-stroke-color': colours.flare,
          },
        });
      }
      const flagged = m as unknown as { __sootWired?: boolean };
      if (!flagged.__sootWired) {
        flagged.__sootWired = true;
        m.on('click', (e) => {
          // In pin mode a tap places the report location rather than selecting a site.
          if (!pinModeRef.current) return;
          onPinRef.current?.(e.lngLat.lat, e.lngLat.lng);
        });
        m.on('click', 'flare-points', (e) => {
          if (pinModeRef.current) return;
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
      // Bundled into a chunk, MapLibre resolves its tile worker against
      // import.meta.url and lands on a path that does not exist, so the map
      // draws nothing. Point it at the copy served from public/.
      maplibre.setWorkerUrl('/maplibre/maplibre-gl-worker.mjs');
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

  /**
   * Fades and scales the flare points in on the first map load of a session,
   * staggered across 400ms with 240ms per point. Reduced motion, and every
   * later load, draw the points at their final state at once.
   * @returns {void}
   */
  const revealOnce = useCallback(() => {
    const map = mapRef.current;
    if (!map || !map.getLayer('flare-points')) return;
    if (revealed.current) return;
    revealed.current = true;
    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let already = true;
    try {
      already = window.sessionStorage.getItem('soot-revealed') === '1';
      window.sessionStorage.setItem('soot-revealed', '1');
    } catch {
      /* storage blocked; treat as already revealed */
    }
    if (reduce || already) return;

    const SPREAD = 0.4;
    const FADE = 0.24;
    const start = performance.now();
    const step = (now: number) => {
      const m = mapRef.current;
      if (!m || !m.getLayer('flare-points')) return;
      const t = Math.min(1, (now - start) / ((SPREAD + FADE) * 1000));
      try {
        m.setPaintProperty('flare-points', 'circle-opacity', [
          'interpolate',
          ['linear'],
          ['-', t, ['*', ['coalesce', ['get', 'seed'], 0], SPREAD]],
          0,
          0,
          FADE,
          1,
        ] as never);
        // Scale from 0.9 to 1 alongside the fade.
        m.setPaintProperty('flare-points', 'circle-radius', [
          '*',
          radiusExpr(minVolume, maxVolume),
          [
            'interpolate',
            ['linear'],
            ['-', t, ['*', ['coalesce', ['get', 'seed'], 0], SPREAD]],
            0,
            0.9,
            FADE,
            1,
          ],
        ] as never);
      } catch {
        return;
      }
      if (t < 1) requestAnimationFrame(step);
      else {
        try {
          m.setPaintProperty('flare-points', 'circle-opacity', 1);
          m.setPaintProperty('flare-points', 'circle-radius', radiusExpr(minVolume, maxVolume) as never);
        } catch {
          /* style gone */
        }
      }
    };
    requestAnimationFrame(step);
  }, [minVolume, maxVolume]);

  // Push sites into the source whenever the year changes or the style swaps.
  useEffect(() => {
    const apply = () => {
      const map = mapRef.current;
      if (!map) return;
      const src = map.getSource('sites') as GeoJSONSource | undefined;
      if (!src) return;
      const features = sites.map((s, i) => ({
        type: 'Feature' as const,
        id: s.id,
        // `seed` spreads the first-visit reveal across the points (section 6.1).
        properties: { id: s.id, name: s.name, volume: s.volume, seed: (i % 97) / 97 },
        geometry: { type: 'Point' as const, coordinates: [s.lng, s.lat] },
      }));
      src.setData({ type: 'FeatureCollection', features });
      revealOnce();
    };
    const map = mapRef.current;
    if (map && map.getSource('sites')) apply();
    window.addEventListener('soot-map-ready', apply);
    return () => window.removeEventListener('soot-map-ready', apply);
  }, [sites, year, styleEpoch, revealOnce]);

  // Selected state and camera.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    try {
      for (const s of sites) {
        map.setFeatureState({ source: 'sites', id: s.id }, { selected: s.id === selectedId });
      }
      const colours = mapColours();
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
          colours.inkDark,
          colours.ground,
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

  // Draw the report pin, and switch the cursor while the reader is placing one.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const apply = () => {
      const src = map.getSource('report-pin') as GeoJSONSource | undefined;
      if (!src) return;
      src.setData({
        type: 'FeatureCollection',
        features: pin
          ? [
              {
                type: 'Feature' as const,
                properties: {},
                geometry: { type: 'Point' as const, coordinates: [pin.lng, pin.lat] },
              },
            ]
          : [],
      });
    };
    if (map.getSource('report-pin')) apply();
    window.addEventListener('soot-map-ready', apply);
    try {
      map.getCanvas().style.cursor = pinMode ? 'crosshair' : '';
    } catch {
      /* canvas not ready */
    }
    return () => window.removeEventListener('soot-map-ready', apply);
  }, [pin, pinMode, styleEpoch]);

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
