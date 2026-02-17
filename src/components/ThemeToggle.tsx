import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

const ThemeToggle = () => {
  const { theme, setTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      className="relative flex items-center bg-muted rounded-full p-0.5 w-14 h-7 border border-border transition-colors duration-200"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label="Toggle theme"
    >
      {/* Sliding indicator */}
      <span
        className={`absolute w-6 h-6 rounded-full bg-background shadow transition-transform duration-300 ease-in-out ${
          isDark ? "translate-x-[26px]" : "translate-x-0"
        }`}
      />
      {/* Sun icon */}
      <span className="relative z-10 flex items-center justify-center w-6 h-6">
        <Sun className="w-3.5 h-3.5 text-foreground" />
      </span>
      {/* Moon icon */}
      <span className="relative z-10 flex items-center justify-center w-6 h-6">
        <Moon className="w-3.5 h-3.5 text-foreground" />
      </span>
    </button>
  );
};

export default ThemeToggle;
