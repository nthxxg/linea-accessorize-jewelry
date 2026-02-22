import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

/**
 * ThemeToggle — pill-shaped light/dark mode switch.
 *
 * Layout:
 *   • Track: 40×22 px rounded-full pill with a 1px border.
 *   • Thumb: 18×18 px circle that slides between left (light) and right (dark).
 *   • Icons: Sun & Moon are absolutely stacked inside the thumb;
 *     only one is visible at a time via opacity crossfade (400ms).
 *
 * Animations:
 *   • Track bg/border: `transition-colors duration-500` for a smooth palette shift.
 *   • Thumb position: `transition-all duration-500` with a spring cubic-bezier
 *     (0.34, 1.56, 0.64, 1) so the circle slightly overshoots then settles.
 *   • Icon swap: `transition-opacity duration-400` for a gentle crossfade.
 *
 * Theming:
 *   • Light — track: bg-muted / border-border  (semantic tokens from design system).
 *   • Dark  — track: bg-zinc-700 / border-zinc-600 (blends with dark chrome).
 *   • Thumb always uses bg-background so it contrasts with either track colour.
 */
const ThemeToggle = () => {
  const { theme, setTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      className={`relative flex items-center rounded-full w-10 h-[22px] border transition-colors duration-500 cursor-pointer ${
        isDark
          ? "bg-zinc-700 border-zinc-600"
          : "bg-muted border-border"
      }`}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label="Toggle theme"
    >
      {/* Sliding thumb */}
      <span
        className={`absolute flex items-center justify-center w-[18px] h-[18px] rounded-full bg-background shadow-sm transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
          isDark ? "translate-x-[19px]" : "translate-x-[1px]"
        }`}
      >
        {/* Sun — visible in light mode */}
        <Sun
          className={`absolute w-3 h-3 text-foreground transition-opacity duration-400 ${
            isDark ? "opacity-0" : "opacity-100"
          }`}
        />
        {/* Moon — visible in dark mode */}
        <Moon
          className={`absolute w-3 h-3 text-foreground transition-opacity duration-400 ${
            isDark ? "opacity-100" : "opacity-0"
          }`}
        />
      </span>
    </button>
  );
};

export default ThemeToggle;
