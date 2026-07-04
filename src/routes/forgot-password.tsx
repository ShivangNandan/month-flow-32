import { createFileRoute } from "@tanstack/react-router";

import { AuthPageShell, ForgotPasswordForm } from "@/features/auth/components";

export const Route = createFileRoute("/forgot-password")({
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  return (
    <AuthPageShell
      title="Reset your password"
      description="Enter your email and we will send a reset link."
    >
      <ForgotPasswordForm />
    </AuthPageShell>
  );
}
