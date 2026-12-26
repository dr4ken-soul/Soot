'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import MapStage, { type MapSite } from './MapStage';
import { SiteDetailPanel, type SiteDetailData } from './SiteDetailPanel';
import { AskPanel } from './AskPanel';
import { ReportPanel } from './ReportPanel';
import { Footer } from './Footer';
import { OfflineBanner } from './OfflineBanner';
import { useFocusTrap } from './useFocusTrap';
import {
  IconMap,
  IconAsk,
  IconReport,
  IconMethod,
  IconPlus,
  IconMinus,
  IconReset,
  IconMenu,
  IconClose,
  IconChevron,
} from './icons';

type PanelKind = 'site' | 'ask' | 'report';
type View = { lng: number; lat: number; zoom: number };

const YEARS = Array.from({ length: 14 }, (_, i) => 2012 + i);

/**
 * Reports whether the viewport is in the phone range, so only one shell is
 * mounted and only one map is created.
 * @returns {boolean | null} True on phones, false above them, null before the first measurement.
 */
function useIsPhone(): boolean | null {
  const [isPhone, setIsPhone] = useState<boolean | null>(null);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const read = () => setIsPhone(mq.matches);
    read();
    mq.addEventListener('change', read);
    return () => mq.removeEventListener('change', read);
  }, []);
  return isPhone;
}

/**
 * The map screen: the side navigation, the map stage and the reading rail on
 * desktop, or the top bar, the full-screen map and the sheets on phones.
 * @param {object} props The unit, the dataset volume range, the release identifier and the default year.
 * @returns {React.ReactNode} The map screen.
 */
export function AppShell({
  unit,
  release,
  minVolume,
  maxVolume,
  yearsDefault = 2025,
}: {
  unit: string;
  release?: string;
  minVolume: number;
  maxVolume: number;
  yearsDefault?: number;
}) {
  const [year, setYear] = useState(yearsDefault);
  const [yearSites, setYearSites] = useState<MapSite[]>([]);
  const [loadingSites, setLoadingSites] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [panel, setPanel] = useState<PanelKind>('site');
  const [detail, setDetail] = useState<SiteDetailData | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [askOpen, setAskOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const controlsRef = useRef<{ zoomIn: () => void; zoomOut: () => void; reset: () => void } | null>(null);
  const initialView = useRef<View | null>(null);
  const booted = useRef(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const askSheetRef = useRef<HTMLDivElement>(null);
  const reportSheetRef = useRef<HTMLDivElement>(null);
  const [hintExpanded, setHintExpanded] = useState(false);
  const isPhone = useIsPhone();

  // Restore view and selection from the URL once.
  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    const url = new URL(window.location.href);
    const y = Number(url.searchParams.get('year'));
    if (YEARS.includes(y)) setYear(y);
    const s = url.searchParams.get('site');
    if (s) setSelectedId(s);
    const p = url.searchParams.get('panel');
    if (p === 'ask' || p === 'report' || p === 'site') setPanel(p);
    const v = url.searchParams.get('view');
    if (v) {
      const [lng, lat, zoom] = v.split(',').map(Number);
      if ([lng, lat, zoom].every((n) => Number.isFinite(n))) initialView.current = { lng, lat, zoom };
    }
  }, []);

  // Open the matching phone sheet once the breakpoint is known.
  useEffect(() => {
    if (isPhone !== true) return;
    if (panel === 'ask') setAskOpen(true);
    if (panel === 'report') setReportOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPhone]);

  // Load the year's sites.
  useEffect(() => {
    let alive = true;
    setLoadingSites(true);
    fetch(`/api/sites?year=${year}`)
      .then((r) => r.json())
      .then((j) => {
        if (!alive) return;
        setYearSites(Array.isArray(j.sites) ? j.sites : []);
        setLoadingSites(false);
      })
      .catch(() => {
        if (alive) setLoadingSites(false);
      });
    return () => {
      alive = false;
    };
  }, [year]);

  // Load the selected site's series.
  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }
    let alive = true;
    fetch(`/api/sites/${encodeURIComponent(selectedId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!alive) return;
        if (j && j.site) {
          setDetail({ site: j.site, unit: j.unit, release: j.release, series: j.series || [] });
        } else {
          setDetail(null);
          setNotice('That site is not in the dataset.');
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [selectedId]);

  /** Keeps the URL in step so a refresh restores site, year, view and panel. */
  const pushUrl = (next: { site?: string | null; year?: number; panel?: PanelKind; view?: View }) => {
    const url = new URL(window.location.href);
    if (next.site !== undefined) {
      if (next.site) url.searchParams.set('site', next.site);
      else url.searchParams.delete('site');
    }
    if (next.year !== undefined) url.searchParams.set('year', String(next.year));
    if (next.panel !== undefined) url.searchParams.set('panel', next.panel);
    if (next.view !== undefined) {
      url.searchParams.set('view', `${next.view.lng.toFixed(2)},${next.view.lat.toFixed(2)},${next.view.zoom.toFixed(2)}`);
    }
    // A new selected site is a step in the history; everything else replaces it.
    if (next.site) window.history.pushState(null, '', url);
    else window.history.replaceState(null, '', url);
  };

  /** Selects a site: the rail on desktop, the full site page on phones. */
  const selectSite = useCallback(
    (id: string) => {
      if (isPhone) {
        const url = new URL(window.location.href);
        url.searchParams.set('site', id);
        window.history.replaceState(null, '', url);
        window.location.assign(`/site/${encodeURIComponent(id)}`);
        return;
      }
      setSelectedId(id);
      setPanel('site');
      setAskOpen(false);
      setReportOpen(false);
      pushUrl({ site: id, panel: 'site' });
    },
    [isPhone],
  );

  const changeYear = (y: number) => {
    setYear(y);
    pushUrl({ year: y });
  };

  const onViewChange = (view: View) => {
    pushUrl({ view });
  };

  const sortedForList = useMemo(
    () => [...yearSites].sort((a, b) => a.name.localeCompare(b.name)),
    [yearSites],
  );

  const openPanel = (kind: PanelKind) => {
    setPanel(kind);
    pushUrl({ panel: kind });
    if (isPhone) {
      setAskOpen(kind === 'ask');
      setReportOpen(kind === 'report');
    }
  };

  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const closeAsk = useCallback(() => setAskOpen(false), []);
  const closeReport = useCallback(() => setReportOpen(false), []);

  // Sheets move focus in on open, close on Escape and return focus on close.
  useFocusTrap(menuOpen, menuRef, closeMenu, { trap: false });
  useFocusTrap(askOpen, askSheetRef, closeAsk, { trap: false });
  useFocusTrap(reportOpen, reportSheetRef, closeReport, { trap: false });

  const phone = isPhone === true;
  const pinMode = panel === 'report' && !phone;
  const reportLat = pin ? pin.lat : (detail?.site.lat ?? null);
  const reportLng = pin ? pin.lng : (detail?.site.lng ?? null);

  const navItems: Array<{ label: string; icon: React.ReactNode; panel: PanelKind | 'method'; href?: string }> = [
    { label: 'Map', icon: <IconMap className="h-6 w-6" />, panel: 'site' },
    { label: 'Ask', icon: <IconAsk className="h-6 w-6" />, panel: 'ask' },
    { label: 'Report', icon: <IconReport className="h-6 w-6" />, panel: 'report' },
    { label: 'Method', icon: <IconMethod className="h-6 w-6" />, panel: 'method', href: '/method' },
  ];

  const askPanel = (onClosePhone?: () => void) => (
    <AskPanel defaultYears={[year]} year={year} siteId={selectedId} onClosePhone={onClosePhone} />
  );

  const reportPanel = (onClosePhone?: () => void) => (
    <ReportPanel
      lat={reportLat}
      lng={reportLng}
      pinHint={phone ? 'close-first' : 'map'}
      onLocationChange={(lat, lng) => setPin(lat !== null && lng !== null ? { lat, lng } : null)}
      onClosePhone={onClosePhone}
    />
  );

  const map = (
    <MapStage
      sites={yearSites}
      selectedId={selectedId}
      year={year}
      minVolume={minVolume}
      maxVolume={maxVolume}
      onSelect={selectSite}
      onViewChange={onViewChange}
      initialView={initialView.current}
      controlsRef={controlsRef}
      pinMode={pinMode}
      pin={pin}
      onPin={(lat, lng) => setPin({ lat, lng })}
    />
  );

  const zoomGroup = (extra: string) => (
    <div className={`z-10 flex flex-col overflow-hidden rounded-sm border border-line-dark ${extra}`}>
      <button
        type="button"
        aria-label="Zoom in"
        onClick={() => controlsRef.current?.zoomIn()}
        className="flex h-11 w-11 items-center justify-center border-b border-line-dark bg-ground-raised text-ink-dark hover:bg-ground focus-visible:z-10"
      >
        <IconPlus className="h-5 w-5" />
      </button>
      <button
        type="button"
        aria-label="Zoom out"
        onClick={() => controlsRef.current?.zoomOut()}
        className="flex h-11 w-11 items-center justify-center border-b border-line-dark bg-ground-raised text-ink-dark hover:bg-ground focus-visible:z-10"
      >
        <IconMinus className="h-5 w-5" />
      </button>
      <button
        type="button"
        aria-label="Reset view"
        onClick={() => controlsRef.current?.reset()}
        className="flex h-11 w-11 items-center justify-center bg-ground-raised text-ink-dark hover:bg-ground focus-visible:z-10"
      >
        <IconReset className="h-5 w-5" />
      </button>
    </div>
  );

  const hiddenSiteList = (
    <>
      {/* The list holds every site of the year, so a bypass link comes first
          (WCAG 2.4.1) and a keyboard reader is never held inside it. */}
      <a href="#past-site-list" className="sr-only focus:not-sr-only focus:absolute focus:left-6 focus:top-28 focus:z-20 focus:rounded-sm focus:bg-ground-raised focus:px-3 focus:py-2 focus:font-body focus:text-sm focus:text-ink-dark">
        Skip the list of {sortedForList.length.toLocaleString('en-GB')} sites
      </a>
      <ul className="sr-only" aria-label={`Sites for ${year}`}>
        {sortedForList.map((s) => (
          <li key={s.id}>
            <button type="button" onClick={() => selectSite(s.id)}>
              {s.name}, {s.volume.toLocaleString('en-GB', { maximumSignificantDigits: 4 })} {unit} for {year}
            </button>
          </li>
        ))}
      </ul>
      <span id="past-site-list" tabIndex={-1} className="sr-only" />
    </>
  );

  const yearSelect = (positionClass: string) => (
    <label className={positionClass}>
      <span className="sr-only">Year</span>
      <select
        value={year}
        onChange={(e) => changeYear(Number(e.target.value))}
        className="rounded-sm border border-line-dark bg-ground-raised px-3 py-2 font-mono text-sm text-ink-dark"
      >
        {YEARS.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>
    </label>
  );

  /* LOGO: assets/soot-icon.png, supplied by the owner. Show the symbol alone, at 40 by 40 pixels,
     with no wordmark or text beside it. Use the file as supplied. Do not redraw, trace, recolour
     or generate a mark. */
  const logo = (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/icons/soot-icon-192.png" width={40} height={40} alt="Soot" className="size-10 rounded-sm" />
  );

  return (
    <div className="min-h-dvh bg-ground text-ink-dark">
      <OfflineBanner suffix="Reports need a connection." />

      {!phone ? (
        <div className="grid h-dvh grid-cols-[72px_minmax(0,1fr)_320px] overflow-hidden bg-ground text-ink-dark lg:grid-cols-[224px_minmax(0,1fr)_360px]">
          <nav className="z-10 flex h-full flex-col gap-1 border-r border-line-dark bg-ground p-4" aria-label="Main">
            <a href="/" className="mb-4 flex items-center rounded-sm" aria-label="Soot home">
              {logo}
            </a>
            {navItems.map((item) =>
              item.href ? (
                <a
                  key={item.label}
                  href={item.href}
                  className="flex h-11 items-center gap-3 rounded-sm px-3 font-body text-sm text-ink-dark hover:bg-ground-raised focus-visible:ring-2 focus-visible:ring-focus"
                  title={item.label}
                >
                  {item.icon}
                  <span className="hidden lg:inline">{item.label}</span>
                </a>
              ) : (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => openPanel(item.panel as PanelKind)}
                  aria-current={panel === item.panel ? 'page' : undefined}
                  className={`flex h-11 items-center gap-3 rounded-sm px-3 font-body text-sm text-ink-dark hover:bg-ground-raised focus-visible:ring-2 focus-visible:ring-focus ${
                    panel === item.panel ? 'bg-ground-raised' : ''
                  }`}
                  title={item.label}
                >
                  {item.icon}
                  <span className="hidden lg:inline">{item.label}</span>
                </button>
              ),
            )}
          </nav>

          <main className="relative h-full min-w-0">
            <div className="absolute left-6 top-6 z-10 max-w-md animate-[fadein_200ms_ease-out] rounded-sm bg-ground/85 p-4 text-ink-dark backdrop-blur-sm motion-reduce:animate-none">
              <h1 className="font-display text-[28px] leading-[34px]">Where gas is burned, month by month</h1>
              <p className="mt-2 font-body text-base leading-6 text-ink-dark/90">
                Satellite estimates of flaring at sites worldwide, from 2012 to 2025.
              </p>
            </div>
            <p className="absolute right-6 top-6 font-mono text-xs text-ink-dark">
              Data covers January 2012 to December 2025.
            </p>
            {yearSelect('absolute right-6 top-16 z-10')}

            {map}

            {zoomGroup('absolute bottom-6 left-6')}
            {hiddenSiteList}

            <div aria-live="polite" className="sr-only">
              {detail && selectedId
                ? `${detail.site.name}, ${year}. ${detail.series.find((x) => x.year === year)?.volume ?? 'No figures'} ${unit}.`
                : ''}
            </div>

            {loadingSites ? (
              <div className="absolute bottom-6 right-6 z-10 flex items-center gap-2 rounded-sm bg-ground/85 px-3 py-2 font-mono text-xs text-ink-dark">
                <span className="inline-block h-4 w-4 animate-pulse rounded-sm bg-line-dark motion-reduce:animate-none" aria-hidden />
                Loading
              </div>
            ) : null}
            {notice ? (
              <p role="status" className="absolute bottom-20 right-6 z-10 rounded-sm bg-ground/85 px-3 py-2 font-body text-xs text-ink-dark">
                {notice}
              </p>
            ) : null}
          </main>

          <aside className="z-10 flex h-full flex-col overflow-y-auto border-l border-line-light bg-rail text-rail-ink">
            {panel === 'ask' ? askPanel() : panel === 'report' ? reportPanel() : (
              <SiteDetailPanel data={detail} year={year} onSelectYear={changeYear} />
            )}
            <div className="mt-auto">
              <Footer />
            </div>
          </aside>
        </div>
      ) : (
        <>
          <header className="fixed inset-x-0 top-0 z-10 flex h-14 items-center justify-between bg-ground px-4 pt-[env(safe-area-inset-top)] text-ink-dark">
            <a href="/" className="flex items-center" aria-label="Soot home">
              {logo}
            </a>
            <button
              ref={menuButtonRef}
              type="button"
              aria-label="Menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-sm border border-line-dark"
            >
              {menuOpen ? <IconClose className="h-5 w-5" /> : <IconMenu className="h-5 w-5" />}
            </button>
          </header>

          {menuOpen ? (
            <>
              <button
                type="button"
                aria-label="Close menu"
                onClick={closeMenu}
                className="fixed inset-0 z-10 cursor-default bg-ground/40"
              />
              <div
                ref={menuRef}
                role="dialog"
                aria-label="Main menu"
                className="fixed inset-x-0 top-0 z-20 max-h-dvh overflow-y-auto bg-rail p-6 text-rail-ink shadow-[0_8px_24px_rgba(0,0,0,0.18)]"
              >
                <nav className="mt-14 flex flex-col gap-2" aria-label="Main">
                  {navItems.map((item) =>
                    item.href ? (
                      <a
                        key={item.label}
                        href={item.href}
                        className="flex h-11 items-center gap-3 rounded-sm px-3 font-body text-base text-rail-ink"
                      >
                        {item.icon}
                        {item.label}
                      </a>
                    ) : (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          openPanel(item.panel as PanelKind);
                        }}
                        className="flex h-11 items-center gap-3 rounded-sm px-3 font-body text-base text-rail-ink"
                      >
                        {item.icon}
                        {item.label}
                      </button>
                    ),
                  )}
                </nav>
                <div className="-mx-6 mt-6">
                  <Footer />
                </div>
              </div>
            </>
          ) : null}

          <main className="fixed inset-0 top-14">
            <div className="absolute left-4 top-4 z-10 max-w-[calc(100%-2rem)] animate-[fadein_200ms_ease-out] rounded-sm bg-ground/85 p-3 text-ink-dark backdrop-blur-sm motion-reduce:animate-none">
              <h1 className="font-display text-[22px] leading-[28px]">Where gas is burned, month by month</h1>
              {hintExpanded ? (
                <p className="mt-2 font-body text-sm leading-5 text-ink-dark/90">
                  Satellite estimates of flaring at sites worldwide, from 2012 to 2025.
                </p>
              ) : null}
              <p className="mt-1 font-mono text-xs text-ink-dark">Data covers January 2012 to December 2025.</p>
              <button
                type="button"
                onClick={() => setHintExpanded((v) => !v)}
                aria-expanded={hintExpanded}
                className="mt-1 inline-flex h-11 items-center gap-1 font-mono text-xs text-ink-dark"
              >
                More{' '}
                <IconChevron
                  className={`h-4 w-4 transition-transform motion-reduce:transition-none ${hintExpanded ? 'rotate-180' : ''}`}
                />
              </button>
            </div>

            {yearSelect('absolute right-4 top-4 z-10')}

            {map}

            {zoomGroup('absolute bottom-[calc(1.5rem+env(safe-area-inset-bottom))] left-4')}
            {hiddenSiteList}
          </main>

          {askOpen ? (
            <>
              <button
                type="button"
                aria-label="Close the Ask panel"
                onClick={closeAsk}
                className="fixed inset-0 z-10 cursor-default bg-ground/40"
              />
              <div
                ref={askSheetRef}
                className="fixed inset-x-0 bottom-0 z-20 max-h-[70dvh] translate-y-0 overflow-y-auto rounded-t-sm bg-rail p-4 pb-[env(safe-area-inset-bottom)] text-rail-ink shadow-[0_8px_24px_rgba(0,0,0,0.18)] transition-transform duration-200 ease-out motion-reduce:transition-none"
                role="dialog"
                aria-label="Ask about the data"
              >
                {askPanel(closeAsk)}
              </div>
            </>
          ) : null}

          {reportOpen ? (
            <>
              <button
                type="button"
                aria-label="Close the report flow"
                onClick={closeReport}
                className="fixed inset-0 z-10 cursor-default bg-ground/40"
              />
              <div
                ref={reportSheetRef}
                className="fixed inset-x-0 bottom-0 z-20 max-h-[70dvh] translate-y-0 overflow-y-auto rounded-t-sm bg-rail p-4 pb-[env(safe-area-inset-bottom)] text-rail-ink shadow-[0_8px_24px_rgba(0,0,0,0.18)] transition-transform duration-200 ease-out motion-reduce:transition-none"
                role="dialog"
                aria-label="Report a flare"
              >
                {reportPanel(closeReport)}
              </div>
            </>
          ) : null}
        </>
      )}
    </div>
  );
}
