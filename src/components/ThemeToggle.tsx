import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

const ThemeToggle = () => {
  const { theme, setTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      className="relative flex items-center bg-muted rounded-full w-16 h-8 border border-border transition-colors duration-300 cursor-pointer"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label="Toggle theme"
    >
      {/* Sliding thumb with icon */}
      <span
        className={`absolute flex items-center justify-center w-7 h-7 rounded-full bg-background shadow-md transition-transform duration-300 ease-in-out ${
          isDark ? "translate-x-[33px]" : "translate-x-[1px]"
        }`}
      >
        {isDark ? (
          <Moon className="w-4 h-4 text-foreground" />
        ) : (
          <Sun className="w-4 h-4 text-foreground" />
        )}
      </span>
    </button>
  );
};

export default ThemeToggle;
