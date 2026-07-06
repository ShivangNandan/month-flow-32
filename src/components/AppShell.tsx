import { QuickAddExpenseDialog } from "@/components/QuickAddExpenseDialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Sheet, SheetClose, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from "@/features/auth";
import { exportExcel, exportPDF, printReport } from "@/lib/expense-export";
import { store } from "@/lib/expense-store";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  BarChart3,
  ChevronDown,
  Download,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PieChart,
  Printer,
  Search,
  Settings,
  Sun,
  Table2,
  Undo2,
  User,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";

const nav = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/table", label: "Monthly Summary", icon: Table2 },
  { to: "/categories", label: "Categories", icon: PieChart },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const [dark, setDark] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");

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
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/95 backdrop-blur-xl shadow-sm print:hidden">
        <div className="mx-auto flex h-16 max-w-screen-2xl items-center gap-4 px-4 lg:px-8">
          <div className="flex flex-shrink-0 items-center gap-3">
            <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="flex xl:hidden">
                  <Menu className="size-5" />
                  <span className="sr-only">Open navigation</span>
                </Button>
              </SheetTrigger>

              <SheetContent side="left" className="z-50 w-[85vw] max-w-sm p-0">
                <div className="flex items-center justify-between gap-3 border-b border-border/70 px-4 py-4">
                  <div>
                    <p className="text-sm font-semibold">ExpenseFlow menu</p>
                    <p className="text-xs text-muted-foreground">Navigate and access actions</p>
                  </div>
                  {/* <SheetClose asChild>
                    <Button variant="ghost" size="icon">
                      <X className="size-5" />
                      <span className="sr-only">Close menu</span>
                    </Button>
                  </SheetClose> */}
                </div>
                <div className="space-y-1 px-3 py-4">
                  {nav.map((n) => (
                    <Link
                      key={n.to}
                      to={n.to}
                      activeOptions={{ exact: true }}
                      activeProps={{ className: "bg-secondary text-foreground" }}
                      inactiveProps={{ className: "text-muted-foreground" }}
                      className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors hover:bg-secondary/50"
                      onClick={() => setMobileNavOpen(false)}
                    >
                      <n.icon className="size-5" />
                      {n.label}
                    </Link>
                  ))}
                </div>
                <div className="border-t border-border/70 px-4 py-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="h-10 w-full rounded-xl border-input bg-background pl-10 pr-3"
                      placeholder="Search transactions, merchants or categories..."
                    />
                  </div>
                </div>
                <div className="border-t border-border/70 px-4 py-4 space-y-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full justify-start gap-3"
                    onClick={() => {
                      exportExcel(store.get());
                      toast.success("Excel exported");
                    }}
                  >
                    <Download className="size-4" />
                    Export
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full justify-start gap-3"
                    onClick={() => {
                      if (store.undo()) toast.success("Undone");
                      else toast.info("Nothing to undo");
                    }}
                  >
                    <Undo2 className="size-4" />
                    Undo
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full justify-start gap-3"
                    onClick={toggleDark}
                  >
                    {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
                    Theme
                  </Button>
                </div>
                <div className="border-t border-border/70 px-4 py-4 space-y-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full justify-start gap-3"
                    onClick={() => toast.info("Settings not available in this preview.")}
                  >
                    <Settings className="size-4" />
                    Settings
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full justify-start gap-3"
                    onClick={handleSignOut}
                    disabled={isSigningOut}
                  >
                    <LogOut className="size-4" />
                    Logout
                  </Button>
                </div>
              </SheetContent>
            </Sheet>

            <Link to="/" className="flex items-center gap-3">
              <div className="size-9 rounded-2xl bg-gradient-to-br from-primary to-success grid place-items-center text-white shadow-[var(--shadow-glow)]">
                ₹
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold leading-none">ExpenseFlow</p>
                <p className="text-xs text-muted-foreground leading-none">
                  Personal Finance Dashboard
                </p>
              </div>
            </Link>
          </div>

          <nav className="hidden xl:flex items-center gap-1 ml-6">
            {nav.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                activeOptions={{ exact: true }}
                activeProps={{ className: "bg-secondary text-foreground" }}
                inactiveProps={{
                  className: "text-muted-foreground hover:text-foreground hover:bg-secondary/60",
                }}
                className="
inline-flex
items-center
gap-2
rounded-lg
px-3
py-2
text-sm
font-medium
whitespace-nowrap
transition-colors
hover:bg-secondary
"
              >
                <n.icon className="size-4" />
                {n.label}
              </Link>
            ))}
          </nav>

          <div className="hidden xl:flex flex-1 items-center justify-center px-4">
            <div className="relative w-full max-w-md">
              <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-10 w-full rounded-xl border-input bg-background pl-10 pr-3"
                placeholder="Search transactions, merchants or categories..."
              />
            </div>
          </div>

          <div className="ml-auto flex flex-shrink-0 items-center gap-2">
            <div className="hidden lg:flex items-center gap-2">
              <QuickAddExpenseDialog triggerLabel="Add Expense" />
            </div>

            <div className="hidden sm:flex items-center gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="hidden lg:inline-flex items-center gap-2">
                    <Download className="h-4 w-4" />
                    Export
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

              <Button
                variant="outline"
                size="icon"
                title="Undo last action"
                aria-label="Undo last action"
                onClick={() => {
                  if (store.undo()) toast.success("Undone");
                  else toast.info("Nothing to undo");
                }}
              >
                <Undo2 className="size-4" />
              </Button>

              <Button
                variant="outline"
                size="icon"
                title="Toggle theme"
                aria-label="Toggle theme"
                onClick={toggleDark}
              >
                {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
              </Button>
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="hidden xl:inline-flex items-center gap-2">
                  <User className="size-4" />
                  Profile
                  <ChevronDown className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => toast.info("Settings are not yet available.")}>
                  <Settings className="size-4 mr-2" /> Settings
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleSignOut}>
                  <LogOut className="size-4 mr-2" /> Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" className="xl:hidden">
                  <User className="size-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => toast.info("Settings are not yet available.")}>
                  <Settings className="size-4 mr-2" /> Settings
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleSignOut}>
                  <LogOut className="size-4 mr-2" /> Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] px-4 sm:px-6 py-6 pb-24 md:pb-6 animate-fade-in">
        {children}
      </main>

      <div className="fixed bottom-4 right-4 z-30 md:hidden">
        <QuickAddExpenseDialog triggerLabel="Add Expense" />
      </div>
    </div>
  );
}
