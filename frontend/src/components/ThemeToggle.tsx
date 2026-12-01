import Moon from "lucide-react/dist/esm/icons/moon";
import Sun from "lucide-react/dist/esm/icons/sun";
import { useTheme } from "next-themes";

/**
 * ThemeToggle — pill-shaped light/dark mode switch.
 *
 * Layout:
 *   • Track: 40×22 px rounded-full pill with a 1px border.
 *   • Thumb: 18×18 px circle that slides between left (light) and right (dark).
 *   • Icons: Sun & Moon absolutely stacked inside the thumb.
 *
 * Animations (layered for premium feel):
 *   1. Button press  — `active:scale-[0.95]` gives instant tactile feedback on click.
 *   2. Thumb slide   — 500ms spring cubic-bezier(0.34,1.56,0.64,1): overshoots ~15% then settles.
 *   3. Thumb shadow  — deeper in dark mode, lighter in light mode (adds depth).
 *   4. Icon exit     — outgoing icon fades + rotates out + shrinks immediately (delay-0).
 *   5. Icon enter    — incoming icon waits 100ms (delay-100) so icons never compete visually.
 *   6. Icon colors   — Sun = amber-500 (warm), Moon = sky-300 (cool) for thematic meaning.
 *   7. Track colors  — 500ms crossfade + subtle outer glow in dark mode.
 *
 * Theming:
 *   • Light — track: bg-muted / border-border  (semantic tokens from design system).
 *   • Dark  — track: bg-zinc-700 / border-zinc-600 + soft outer glow.
 *   • Thumb always uses bg-background so it contrasts with either track colour.
 */
const ThemeToggle = () => {
  const { theme, setTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      className={`relative flex items-center rounded-full w-10 h-[22px] border select-none
        cursor-pointer transition-all duration-500 active:scale-[0.95] ${
        isDark
          ? "bg-zinc-700 border-zinc-600 shadow-[0_0_10px_rgba(113,113,122,0.25)]"
          : "bg-muted border-border"
      }`}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
    >
      {/* Sliding thumb — spring physics + adaptive shadow */}
      <span
        className={`absolute flex items-center justify-center w-[18px] h-[18px] rounded-full bg-background
          transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
          isDark
            ? "translate-x-[19px] shadow-[0_1px_4px_rgba(0,0,0,0.5)]"
            : "translate-x-[1px] shadow-[0_1px_3px_rgba(0,0,0,0.12)]"
        }`}
      >
        {/* Sun — amber, spins -90° out when going dark, spins in from 0° when going light */}
        <Sun
          className={`absolute w-3 h-3  transition-all duration-300 ${
            isDark
              ? "opacity-0 -rotate-90 scale-50 delay-0"
              : "opacity-100 rotate-0 scale-100 delay-100"
          }`}
        />
        {/* Moon — sky blue, spins in from 90° when going dark, spins out when going light */}
        <Moon
          className={`absolute w-3 h-3  transition-all duration-300 ${
            isDark
              ? "opacity-100 rotate-0 scale-100 delay-100"
              : "opacity-0 rotate-90 scale-50 delay-0"
          }`}
        />
      </span>
    </button>
  );
};

export default ThemeToggle;
