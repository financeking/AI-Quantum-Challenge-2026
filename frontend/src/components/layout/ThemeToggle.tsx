import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "../ui/Button";

export function ThemeToggle() {
  const [dark, setDark] = useState(() => localStorage.getItem("smehs.theme") === "dark");
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("smehs.theme", dark ? "dark" : "light");
  }, [dark]);
  return (
    <Button variant="ghost" size="icon" onClick={() => setDark((value) => !value)} icon={dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}>
      Toggle theme
    </Button>
  );
}
