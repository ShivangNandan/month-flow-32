import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import {
  Moon,
  Sun,
  LayoutDashboard,
  Table2,
  PieChart,
  BarChart3,
  Undo2,
  RotateCcw,
  Download,
  FileText,
  Printer,
  LogOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { store } from "@/lib/expense-store";
import { exportExcel, exportPDF, printReport } from "@/lib/expense-export";
import { toast } from "sonner";
import { useAuth } from "@/features/auth";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";

const nav = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/table", label: "Monthly Table", icon: Table2 },
  { to: "/categories", label: "Categories", icon: PieChart },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const [dark, setDark] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const navigate = useNavigate();
  const { signOut } = useAuth();

  useEffect(() => {
    const stored = localStorage.getItem("theme");
    const isDark =
      stored === "dark" || (!stored && window.matchMedia("(prefers-color-scheme: dark)").matches);
    setDark(isDark);
    document.documentElement.classList.toggle("dark", isDark);
  }, []);

  const toggleDark = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
  };

  const handleSignOut = async () => {
    setIsSigningOut(true);
    const result = await signOut();
    setIsSigningOut(false);

    if (!result.ok) {
      toast.error(result.error.message);
      return;
    }

    toast.success("Signed out");
    void navigate({ to: "/login" });
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 glass-card !rounded-none !border-x-0 !border-t-0 print:hidden">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 py-3 flex items-center gap-4">
          <Link to="/" className="flex items-center gap-2 font-display font-bold text-lg">
            <div className="size-9 rounded-xl bg-gradient-to-br from-primary to-success grid place-items-center text-white shadow-[var(--shadow-glow)]">
              ₹
            </div>
            <span className="hidden sm:inline">Expense Tracker</span>
          </Link>

          <nav className="ml-4 hidden md:flex items-center gap-1">
            {nav.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                activeOptions={{ exact: true }}
                activeProps={{ className: "bg-secondary text-foreground" }}
                inactiveProps={{
                  className: "text-muted-foreground hover:text-foreground hover:bg-secondary/60",
                }}
                className="px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
              >
                <n.icon className="size-4" />
                {n.label}
              </Link>
            ))}
          </nav>

          <div className="flex-1" />

          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                if (store.undo()) toast.success("Undone");
                else toast.info("Nothing to undo");
              }}
              title="Undo"
            >
              <Undo2 className="size-4" />
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" title="Export">
                  <Download className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  onClick={() => {
                    exportExcel(store.get());
                    toast.success("Excel exported");
                  }}
                >
                  <Download className="size-4 mr-2" /> Export Excel
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    exportPDF(store.get());
                    toast.success("PDF exported");
                  }}
                >
                  <FileText className="size-4 mr-2" /> Export PDF
                </DropdownMenuItem>
                <DropdownMenuItem onClick={printReport}>
                  <Printer className="size-4 mr-2" /> Print
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" size="sm" title="Reset year">
                  <RotateCcw className="size-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Reset the year?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will clear all months. You can undo this action.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => {
                      store.reset();
                      toast.success("Year reset");
                    }}
                  >
                    Reset
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            <Button variant="ghost" size="sm" onClick={toggleDark} title="Toggle theme">
              {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={handleSignOut}
              disabled={isSigningOut}
              title="Log out"
            >
              <LogOut className="size-4" />
            </Button>
          </div>
        </div>

        {/* Mobile nav */}
        <nav className="md:hidden flex items-center gap-1 px-3 pb-2 overflow-x-auto">
          {nav.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: true }}
              activeProps={{ className: "bg-secondary text-foreground" }}
              inactiveProps={{ className: "text-muted-foreground" }}
              className="px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 whitespace-nowrap"
            >
              <n.icon className="size-3.5" />
              {n.label}
            </Link>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-[1400px] px-4 sm:px-6 py-6 animate-fade-in">{children}</main>
    </div>
  );
}
