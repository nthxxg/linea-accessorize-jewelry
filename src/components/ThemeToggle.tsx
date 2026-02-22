import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

const ThemeToggle = () => {
  const { theme, setTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      className={`relative flex items-center rounded-full w-16 h-8 border transition-colors duration-500 cursor-pointer ${
        isDark
          ? "bg-zinc-700 border-zinc-600"
          : "bg-muted border-border"
      }`}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label="Toggle theme"
    >
      <span
        className={`absolute flex items-center justify-center w-7 h-7 rounded-full bg-background shadow-md transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
          isDark ? "translate-x-[33px] scale-100" : "translate-x-[1px] scale-100"
        }`}
      >
        {/* Sun icon */}
        <Sun
          className={`absolute w-4 h-4 text-foreground transition-opacity duration-400 ${
            isDark ? "opacity-0" : "opacity-100"
          }`}
        />
        {/* Moon icon */}
        <Moon
          className={`absolute w-4 h-4 text-foreground transition-opacity duration-400 ${
            isDark ? "opacity-100" : "opacity-0"
          }`}
        />
      </span>
    </button>
  );
};

export default ThemeToggle;
