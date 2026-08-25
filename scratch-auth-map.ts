/* Throwaway: feeds normalizeAuthError() the exact payloads apps/api returns
   (verified by src/tests/auth-failures) plus the transport failures fetch can
   throw, and prints what the forms would show. Delete after running. */
import {
  normalizeAuthError,
  validateSignInForm,
  validateSignUpForm,
} from "./apps/web/lib/auth/errors";

const signInCases: [string, unknown][] = [
  ["wrong password / unknown email (401)", { code: "INVALID_EMAIL_OR_PASSWORD", message: "Invalid email or password", status: 401, statusText: "Unauthorized" }],
  ["malformed email (400)", { code: "INVALID_EMAIL", message: "Invalid email", status: 400, statusText: "Bad Request" }],
  ["missing password (400)", { code: "VALIDATION_ERROR", message: "[body.password] Invalid input: expected string, received undefined", status: 400, statusText: "Bad Request" }],
  ["unverified account (403)", { code: "EMAIL_NOT_VERIFIED", message: "Email not verified", status: 403, statusText: "Forbidden" }],
  ["banned account (403)", { code: "BANNED_USER", message: "You have been banned from this application", status: 403, statusText: "Forbidden" }],
  ["session create failed (401)", { code: "FAILED_TO_CREATE_SESSION", message: "Failed to create session", status: 401 }],
  ["rate limited (429)", { message: "Too many requests. Please try again later.", status: 429, statusText: "Too Many Requests" }],
  ["server error (500)", { message: "Internal Server Error", status: 500, statusText: "Internal Server Error" }],
  ["api/proxy down (404)", { message: "Not Found", status: 404, statusText: "Not Found" }],
  ["network failure (thrown)", new TypeError("Failed to fetch")],
  ["timeout (thrown)", Object.assign(new Error("aborted"), { name: "AbortError" })],
  ["unknown code", { code: "SOMETHING_NEW", message: "raw dev text", status: 400 }],
  ["nonsense value", undefined],
];

const signUpCases: [string, unknown][] = [
  ["duplicate email, dev (422)", { code: "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL", message: "User already exists. Use another email.", status: 422, statusText: "Unprocessable Entity" }],
  ["password too short (400)", { code: "PASSWORD_TOO_SHORT", message: "Password too short", status: 400 }],
  ["password too long (400)", { code: "PASSWORD_TOO_LONG", message: "Password too long", status: 400 }],
  ["malformed email (400)", { code: "VALIDATION_ERROR", message: "[body.email] Invalid email address", status: 400 }],
  ["missing name (400)", { code: "VALIDATION_ERROR", message: "[body.name] Invalid input: expected string, received undefined", status: 400 }],
  ["missing name + email (400)", { code: "VALIDATION_ERROR", message: "[body.name] Invalid input: expected string, received undefined; [body.email] Invalid email address", status: 400 }],
  ["user create failed (422)", { code: "FAILED_TO_CREATE_USER", message: "Failed to create user", status: 422 }],
  ["zod details from apps/api errorHandler (422)", { message: "Validation failed", status: 422, details: [{ path: ["body", "email"], message: "Enter a work email" }] }],
  ["network failure (thrown)", new TypeError("Load failed")],
];

for (const [flow, cases] of [["signIn", signInCases], ["signUp", signUpCases]] as const) {
  console.log(`\n=== ${flow} ===`);
  for (const [label, cause] of cases) {
    const r = normalizeAuthError(cause, flow as "signIn" | "signUp");
    const fields = Object.entries(r.fieldErrors).map(([k, v]) => `${k}: "${v}"`).join(" | ");
    console.log(
      `- ${label}\n    code=${r.code}${r.action ? ` action=${r.action}` : ""}` +
        `${r.invalidFields.length ? ` highlight=[${r.invalidFields}]` : ""}` +
        `\n    banner: "${r.message}"${fields ? `\n    fields: ${fields}` : ""}`,
    );
  }
}

console.log("\n=== client-side validation ===");
console.log("signIn empty:", validateSignInForm({ email: "", password: "" }));
console.log("signIn bad email:", validateSignInForm({ email: "nope", password: "x" }));
console.log("signIn ok:", validateSignInForm({ email: "a@b.com", password: "x" }));
console.log("signUp empty:", validateSignUpForm({ name: "", email: "", password: "", confirmPassword: "" }));
console.log("signUp short pw + mismatch:", validateSignUpForm({ name: "A", email: "a@b.com", password: "short", confirmPassword: "other" }));
console.log("signUp mismatch only:", validateSignUpForm({ name: "A", email: "a@b.com", password: "Password123!", confirmPassword: "Password123" }));
console.log("signUp too long:", validateSignUpForm({ name: "A", email: "a@b.com", password: "p".repeat(129), confirmPassword: "p".repeat(129) }));
console.log("signUp ok:", validateSignUpForm({ name: "A", email: "a@b.com", password: "Password123!", confirmPassword: "Password123!" }));
