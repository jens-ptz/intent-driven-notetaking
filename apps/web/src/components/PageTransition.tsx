import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation, type Location } from 'react-router-dom';

type TransitionStage = 'idle' | 'exiting' | 'entering';

const EXIT_MS = 100;
const ENTER_MS = 150;
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function readPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function transitionKeyOf(loc: Location): string {
  return `${loc.pathname}${loc.search}`;
}

/**
 * Wraps the route tree in a quick blend-out (100ms) -> blend-in (150ms) opacity
 * transition whenever `pathname` or `search` changes (route navigation, note
 * selection, or adding/removing tags), keeping the header and sidebar steady.
 */
export function PageTransition({
  children,
}: {
  children: (location: Location, stage: TransitionStage) => ReactNode;
}): JSX.Element {
  const location = useLocation();
  const [displayLocation, setDisplayLocation] = useState<Location>(location);
  const [stage, setStage] = useState<TransitionStage>('idle');
  const [reducedMotion, setReducedMotion] = useState<boolean>(readPrefersReducedMotion);

  const latestLocationRef = useRef<Location>(location);
  latestLocationRef.current = location;

  const exitTimerRef = useRef<number | undefined>();
  const enterTimerRef = useRef<number | undefined>();

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const media = window.matchMedia(REDUCED_MOTION_QUERY);
    setReducedMotion(media.matches);
    const onChange = (event: MediaQueryListEvent): void => {
      setReducedMotion(event.matches);
    };
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== undefined) {
        window.clearTimeout(exitTimerRef.current);
      }
      if (enterTimerRef.current !== undefined) {
        window.clearTimeout(enterTimerRef.current);
      }
    };
  }, []);

  const targetKey = transitionKeyOf(location);
  const displayKey = transitionKeyOf(displayLocation);

  useEffect(() => {
    if (targetKey === displayKey) {
      return;
    }

    if (enterTimerRef.current !== undefined) {
      window.clearTimeout(enterTimerRef.current);
      enterTimerRef.current = undefined;
    }

    if (reducedMotion || readPrefersReducedMotion()) {
      if (exitTimerRef.current !== undefined) {
        window.clearTimeout(exitTimerRef.current);
        exitTimerRef.current = undefined;
      }
      const pathnameChanged = location.pathname !== displayLocation.pathname;
      setDisplayLocation(location);
      setStage('idle');
      if (pathnameChanged) {
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
      return;
    }

    // If an exit is already in flight, let it finish and swap straight to the
    // newest location so rapid consecutive clicks converge cleanly.
    if (exitTimerRef.current !== undefined) {
      return;
    }

    setStage('exiting');
    exitTimerRef.current = window.setTimeout(() => {
      exitTimerRef.current = undefined;
      const nextLocation = latestLocationRef.current;
      const pathnameChanged = nextLocation.pathname !== displayLocation.pathname;
      setDisplayLocation(nextLocation);
      setStage('entering');
      if (pathnameChanged) {
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
      enterTimerRef.current = window.setTimeout(() => {
        enterTimerRef.current = undefined;
        setStage('idle');
      }, ENTER_MS);
    }, EXIT_MS);
  }, [targetKey, displayKey, reducedMotion, location, displayLocation.pathname]);

  const stageClass =
    stage === 'exiting'
      ? 'page-transition-exiting'
      : stage === 'entering'
        ? 'page-transition-entering'
        : '';

  return (
    <div
      data-testid="page-transition"
      data-transition-stage={stage}
      data-transition-key={displayKey}
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
      className={`page-transition ${stageClass}`.trim()}
    >
      {children(displayLocation, stage)}
    </div>
  );
}
