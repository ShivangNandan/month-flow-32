import { createFileRoute } from "@tanstack/react-router";

import { AuthPageShell, SignupForm } from "@/features/auth/components";

export const Route = createFileRoute("/signup")({
  component: SignupPage,
});

function SignupPage() {
  return (
    <AuthPageShell
      title="Create your account"
      description="Start tracking income, expenses, and savings securely."
    >
      <SignupForm />
    </AuthPageShell>
  );
}
