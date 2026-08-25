"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@repo/auth";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Card } from "@repo/ui/components/card";
import { toast } from "sonner";
import EngineIllustration from "../../../components/groundwork-landing/engine-illustration";
import {
  MIN_PASSWORD_LENGTH,
  normalizeAuthError,
  validateSignUpForm,
  type AuthFormError,
} from "../../../lib/auth/errors";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<AuthFormError | null>(null);

  // Any edit invalidates whatever the last attempt reported, so the form never
  // shows a message that no longer matches what's in the inputs.
  const clearError = (field: string) => {
    setErrors((prev) => (prev[field] ? { ...prev, [field]: "" } : prev));
    setFormError(null);
  };

  const isInvalid = (field: string) =>
    Boolean(errors[field]) || Boolean(formError?.invalidFields.includes(field));

  const applyFailure = (cause: unknown) => {
    const failure = normalizeAuthError(cause, "signUp");
    setFormError(failure);
    setErrors(failure.fieldErrors);
  };

  const handleSignup = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading) return; // guards Enter-key double submits

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const validationErrors = validateSignUpForm({
      name: trimmedName,
      email: trimmedEmail,
      password,
      confirmPassword,
    });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setFormError(null);
      return;
    }

    setErrors({});
    setFormError(null);
    setLoading(true);
    let navigating = false;
    try {
      // Resolves with `{ error }` for HTTP failures; throws for network ones.
      const { data, error } = await authClient.signUp.email({
        name: trimmedName,
        email: trimmedEmail,
        password,
        callbackURL: `${window.location.origin}/workspace`,
      });

      if (error) {
        applyFailure(error);
        return;
      }

      navigating = true;
      // better-auth returns a session token only when it also signed the user
      // in. A null token means email verification is required first — and it is
      // also what a duplicate sign-up returns once
      // emailAndPassword.requireEmailVerification is on, which is deliberate:
      // the response must not reveal that the email was already registered.
      if (data?.token) {
        toast.success("Signed up successfully!");
        router.push("/workspace");
      } else {
        toast.success("Account created! Check your email to verify it.");
        router.push("/verify-email");
      }
    } catch (err) {
      applyFailure(err);
    } finally {
      if (!navigating) setLoading(false);
    }
  };

  const handleSocialSignup = async (provider: "google" | "github") => {
    if (loading) return;
    setErrors({});
    setFormError(null);
    setLoading(true);
    let redirecting = false;
    try {
      const { error } = await authClient.signIn.social({
        provider,
        callbackURL: `${window.location.origin}/workspace`,
      });
      if (error) {
        applyFailure(error);
        return;
      }
      redirecting = true; // the browser leaves this page on success
    } catch (err) {
      applyFailure(err);
    } finally {
      if (!redirecting) setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
      <div className="flex items-center justify-center bg-white px-4">
        <Card className="w-full max-w-md rounded-sm border-slate-200 shadow-none">
          <div className="p-8">
            <h1 className="mb-2 text-2xl font-semibold">Create your account</h1>
            <p className="mb-6 text-sm text-slate-600">Report civic challenges and track verified impact across your community.</p>

            {formError && (
              <div
                role="alert"
                aria-live="polite"
                className="mb-4 rounded-sm border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                <p>{formError.message}</p>
                {formError.action === "login" && (
                  <Link href="/login" className="mt-1 inline-block font-medium underline">
                    Sign in instead
                  </Link>
                )}
              </div>
            )}

            {/* noValidate: our own messages replace the browser's native
                validation bubbles, which otherwise block submit silently. */}
            <form onSubmit={handleSignup} className="space-y-4" noValidate>
              <div>
                <label htmlFor="name" className="block font-normal text-sm mb-1">
                  Name
                </label>
                <Input
                  id="name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    clearError("name");
                  }}
                  placeholder="Jane Doe"
                  disabled={loading}
                  aria-invalid={isInvalid("name")}
                  aria-describedby={errors.name ? "name-error" : undefined}
                  className={isInvalid("name") ? "border-red-500" : ""}
                />
                {errors.name && (
                  <p id="name-error" className="mt-1 text-sm text-red-500">
                    {errors.name}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="email" className="block text-sm font-normal mb-1">
                  Email
                </label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearError("email");
                  }}
                  placeholder="you@example.com"
                  disabled={loading}
                  aria-invalid={isInvalid("email")}
                  aria-describedby={errors.email ? "email-error" : undefined}
                  className={isInvalid("email") ? "border-red-500" : ""}
                />
                {errors.email && (
                  <p id="email-error" className="mt-1 text-sm text-red-500">
                    {errors.email}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-normal mb-1">
                  Password
                </label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    clearError("password");
                    // Keep the mismatch notice honest while either field changes.
                    clearError("confirmPassword");
                  }}
                  placeholder="Enter your password"
                  disabled={loading}
                  aria-invalid={isInvalid("password")}
                  aria-describedby={
                    errors.password ? "password-error" : "password-hint"
                  }
                  className={isInvalid("password") ? "border-red-500" : ""}
                />
                {errors.password ? (
                  <p id="password-error" className="mt-1 text-sm text-red-500">
                    {errors.password}
                  </p>
                ) : (
                  <p id="password-hint" className="mt-1 text-xs text-slate-500">
                    At least {MIN_PASSWORD_LENGTH} characters.
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="confirmPassword"
                  className="block text-sm font-normal mb-1"
                >
                  Confirm Password
                </label>
                <Input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    clearError("confirmPassword");
                  }}
                  placeholder="Confirm password"
                  disabled={loading}
                  aria-invalid={isInvalid("confirmPassword")}
                  aria-describedby={
                    errors.confirmPassword ? "confirm-password-error" : undefined
                  }
                  className={isInvalid("confirmPassword") ? "border-red-500" : ""}
                />
                {errors.confirmPassword && (
                  <p
                    id="confirm-password-error"
                    className="mt-1 text-sm text-red-500"
                  >
                    {errors.confirmPassword}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                disabled={loading}
                aria-busy={loading}
                className="w-full rounded-sm bg-black text-white hover:bg-slate-800"
              >
                {loading ? "Creating account..." : "Sign Up"}
              </Button>
            </form>

            <div className="my-6 flex items-center gap-3">
              <div className="flex-1 border-t" />
              <span className="text-xs text-slate-600">Or continue with</span>
              <div className="flex-1 border-t" />
            </div>

            <div className="space-y-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleSocialSignup("google")}
                disabled={loading}
                className="w-full rounded-sm"
              >
                Sign up with Google
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleSocialSignup("github")}
                disabled={loading}
                className="w-full rounded-sm"
              >
                Sign up with GitHub
              </Button>
            </div>

            <p className="mt-6 text-center text-sm">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-medium text-black hover:underline"
              >
                Sign in
              </Link>
            </p>
          </div>
        </Card>
      </div>

      <div className="relative hidden flex-col justify-between overflow-hidden bg-black px-14 py-14 text-white lg:flex">
        <div>
          <span className="text-sm font-medium uppercase tracking-[0.2em] text-white/50">
            LokNiti
          </span>
          <h2 className="mt-4 max-w-sm text-3xl font-semibold leading-tight">
            Jan se Samadhan Tak — From citizens to solutions.
          </h2>
          <p className="mt-4 max-w-sm text-sm text-white/50">
            Report civic challenges, match them with student and industry teams,
            and track verified impact from report to resolution.
          </p>
        </div>

        <div className="flex items-center justify-center py-6">
          <EngineIllustration />
        </div>

        <div className="flex items-center justify-between text-xs text-white/30">
          <span>© {new Date().getFullYear()} LokNiti</span>
          <span>report · verify · resolve</span>
        </div>
      </div>
    </div>
  );
}
