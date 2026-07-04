import { createFileRoute } from "@tanstack/react-router";

import { AuthPageShell, ResetPasswordForm } from "@/features/auth/components";

export const Route = createFileRoute("/reset-password")({
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  return (
    <AuthPageShell
      title="Choose a new password"
      description="Create a strong password for your account."
    >
      <ResetPasswordForm />
    </AuthPageShell>
  );
}
