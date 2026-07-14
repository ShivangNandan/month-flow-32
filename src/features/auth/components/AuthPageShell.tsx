import { Link } from "@tanstack/react-router";
import { WalletCards } from "lucide-react";
import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";

type AuthPageShellProps = {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
};

export function AuthPageShell({ title, description, children, footer }: AuthPageShellProps) {
  return (
    <main className="min-h-screen bg-background px-4 py-8 grid place-items-center">
      <div className="w-full max-w-md">
        <Link
          to="/"
          className="mb-6 flex items-center justify-center gap-2 font-display font-bold text-xl"
        >
          <span className="size-10 rounded-xl bg-gradient-to-br from-primary to-success grid place-items-center text-white shadow-[var(--shadow-glow)]">
            <WalletCards className="size-5" />
          </span>
          <span>ExpenseFlow</span>
        </Link>

        <Card className="card-elevated p-6 sm:p-7">
          <div className="mb-6 text-center">
            <h1 className="font-display text-2xl font-bold">{title}</h1>
            <p className="mt-2 text-sm text-muted-foreground">{description}</p>
          </div>
          {children}
          {footer && <div className="mt-6 text-center text-sm text-muted-foreground">{footer}</div>}
        </Card>
      </div>
    </main>
  );
}
