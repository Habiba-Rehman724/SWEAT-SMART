import { Link, useLocation } from "wouter";
import { LayoutDashboard, Calculator, Apple, Dumbbell, HeartPulse, LineChart, User, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard, color: "text-primary" },
  { href: "/calculators", label: "Calculators", icon: Calculator, color: "text-blue-600 dark:text-blue-400" },
  { href: "/nutrition", label: "Nutrition", icon: Apple, color: "text-orange-600 dark:text-orange-400" },
  { href: "/fitness", label: "Fitness", icon: Dumbbell, color: "text-red-600 dark:text-red-400" },
  { href: "/wellness", label: "Wellness", icon: HeartPulse, color: "text-purple-600 dark:text-purple-400" },
  { href: "/progress", label: "Progress", icon: LineChart, color: "text-primary" },
  { href: "/profile", label: "Profile", icon: User, color: "text-primary" },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { theme, setTheme } = useTheme();

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 flex-col border-r bg-card shadow-sm z-10">
        <div className="p-6 flex items-center justify-between">
          <h1 className="text-2xl font-bold tracking-tight text-primary">SweatSmart</h1>
          <Button variant="ghost" size="icon" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
            {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </Button>
        </div>
        <nav className="flex-1 px-4 space-y-2 overflow-y-auto py-4">
          {navItems.map((item) => {
            const isActive = location === item.href;
            return (
              <Link key={item.href} href={item.href}>
                <div
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all cursor-pointer ${
                    isActive ? "bg-muted font-medium" : "hover:bg-muted/50 text-muted-foreground"
                  }`}
                >
                  <item.icon className={`h-5 w-5 ${isActive ? item.color : ""}`} />
                  <span className={isActive ? "text-foreground" : ""}>{item.label}</span>
                </div>
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative">
        <div className="md:hidden flex items-center justify-between p-4 border-b bg-card">
           <h1 className="text-xl font-bold text-primary">SweatSmart</h1>
           <Button variant="ghost" size="icon" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
            {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 md:p-8 pb-24 md:pb-8">
          <div className="max-w-5xl mx-auto h-full">
            {children}
          </div>
        </div>
      </main>

      {/* Mobile Bottom Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 border-t bg-card flex items-center justify-around p-2 pb-safe shadow-[0_-4px_20px_rgba(0,0,0,0.05)] z-50">
        {navItems.map((item) => {
          const isActive = location === item.href;
          return (
            <Link key={item.href} href={item.href}>
              <div className="flex flex-col items-center justify-center p-2 cursor-pointer relative">
                {isActive && (
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-1 bg-primary rounded-b-full" />
                )}
                <item.icon className={`h-6 w-6 mb-1 transition-colors ${isActive ? item.color : "text-muted-foreground"}`} />
                <span className={`text-[10px] font-medium ${isActive ? "text-foreground" : "text-muted-foreground"}`}>
                  {item.label}
                </span>
              </div>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
