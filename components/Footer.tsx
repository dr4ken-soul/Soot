/**
 * The footer shown on every page: source, licence, basemap attribution and the
 * closing report prompt. The licence line carries the `licence` anchor the
 * footer's own Licence link points at.
 * @returns {React.ReactNode} The footer.
 */
export function Footer() {
  return (
    <footer className="border-t border-line-light bg-rail px-6 py-10 text-rail-muted">
      <nav className="mb-6 flex flex-wrap gap-4 font-body text-sm" aria-label="Footer">
        <a href="/method" className="text-rail-ink underline underline-offset-4">
          Method
        </a>
        <a href="#licence" className="text-rail-ink underline underline-offset-4">
          Licence
        </a>
        <a href="/staff" className="text-rail-ink underline underline-offset-4">
          Staff
        </a>
      </nav>
      <p className="font-body text-sm text-rail-muted">
        Earth Observation Group, Payne Institute for Public Policy, Colorado School of Mines. VIIRS
        Nightfire, 2012 to 2025.
      </p>
      <p id="licence" className="mt-2 font-body text-sm text-rail-muted">
        Licence: CC BY-NC 4.0. Non-commercial, with no advertising and no paid tier.
      </p>
      <p className="mt-2 font-body text-sm text-rail-muted">
        OpenFreeMap © OpenMapTiles Data from OpenStreetMap.
      </p>
      <p className="mt-4 font-body text-base">
        <a href="/report" className="text-rail-ink underline underline-offset-4">
          Saw a flare? Report it.
        </a>
      </p>
    </footer>
  );
}
