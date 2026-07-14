import { createFileRoute, Link } from "@tanstack/react-router";

import { AuthPageShell, LoginForm } from "@/features/auth/components";

export const Route = createFileRoute("/login")({
  component: LoginPage,
});

function LoginPage() {
  return (
    <AuthPageShell
      title="Welcome back"
      description="Log in to continue managing your money."
      footer={
        <>
          New to ExpenseFlow?{" "}
          <Link to="/signup" className="font-medium text-primary hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <LoginForm />
    </AuthPageShell>
  );
}
