'use client';

import { useTheme } from 'next-themes';
import type { MouseEvent } from 'react';
import { memo, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import * as _ from './index.css';

const DEFAULT_ANIMATION_DURATION = 400;
const DEFAULT_ANIMATION_EASING = 'ease-in-out';

const ThemeSchemaToggler = memo(() => {
  const { resolvedTheme, setTheme, systemTheme } = useTheme();

  const isDark = resolvedTheme === 'dark';
  const [isMounted, setIsMounted] = useState(false);

  const toggleDark = async (event: MouseEvent<HTMLButtonElement>) => {
    const nextAppearance = isDark ? 'light' : 'dark';
    const nextTheme = nextAppearance === systemTheme ? 'system' : nextAppearance;

    if (
      typeof document.startViewTransition !== 'function' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setTheme(nextTheme);
      return;
    }

    const { height, left, top, width } = event.currentTarget.getBoundingClientRect();
    const x = event.detail ? event.clientX : left + width / 2;
    const y = event.detail ? event.clientY : top + height / 2;

    const transition = document.startViewTransition(() => {
      flushSync(() => setTheme(nextTheme));
    });
    try {
      await transition.ready;
    } catch {
      return;
    }

    const endRadius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

    const clipPath = [`circle(0px at ${x}px ${y}px)`, `circle(${endRadius}px at ${x}px ${y}px)`];

    document.documentElement.animate(
      {
        clipPath
      },
      {
        duration: DEFAULT_ANIMATION_DURATION,
        easing: DEFAULT_ANIMATION_EASING,
        pseudoElement: '::view-transition-new(root)'
      }
    );
  };

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) return null;

  const themeClassName = isDark ? 'onOff' : 'onOff daySwitch';

  return (
    <div id="dayNightSwitch" className="generalWrapper">
      <button
        type="button"
        className={themeClassName}
        role="switch"
        aria-label="Dark mode"
        aria-checked={isDark}
        onClick={toggleDark}
      >
        <span className="star star1" />
        <span className="star star2" />
        <span className="star star3" />
        <span className="star star4" />
        <span className="star star5" />
        <span className="star sky" />
        <span className="sunMoon">
          <span className="crater crater1" />
          <span className="crater crater2" />
          <span className="crater crater3" />
          <span className="cloud part1" />
          <span className="cloud part2" />
        </span>
      </button>
    </div>
  );
});

export default ThemeSchemaToggler;
