/**
 * Turns an authentication failure into something a form can render.
 *
 * The auth API is better-auth (apps/api/src/lib/auth.ts) mounted at /api/auth
 * and reached through next.config.mjs's rewrite. Two failure shapes come out of
 * `authClient.*`, and both have to be handled at every call site:
 *
 *  1. HTTP failures resolve to `{ data: null, error: { code, message, status,
 *     statusText } }`, where `code`/`message` are better-auth's JSON body.
 *  2. Network-level failures (API down, offline, CORS, DNS, proxy misconfig)
 *     *reject* — @better-fetch/fetch does not wrap its `fetch` call — so the
 *     promise throws a TypeError and never produces an `error` object.
 *
 * The codes below are better-auth 1.7.1's BASE_ERROR_CODES plus better-call's
 * VALIDATION_ERROR. The status/code contract is pinned by
 * apps/api/src/tests/auth-failures/auth-failures.test.ts — update both together.
 *
 * Raw backend text is never shown to the user: better-auth messages range from
 * terse ("Password too short") to developer-facing ("[body.name] Invalid input:
 * expected string, received undefined").
 */

/** Mirrors emailAndPassword.minPasswordLength in apps/api/src/lib/auth.ts. */
export const MIN_PASSWORD_LENGTH = 8;
/** better-auth's default emailAndPassword.maxPasswordLength. */
export const MAX_PASSWORD_LENGTH = 128;

/** Which endpoint failed — the same code can need different wording. */
export type AuthFlow = "signIn" | "signUp";

/** A follow-up the form can offer next to the message. */
export type AuthErrorAction = "verifyEmail" | "forgotPassword" | "login" | "retry";

export interface AuthFormError {
  /** Normalized machine code, for callers that branch (never shown to users). */
  code: string;
  /** User-facing summary, shown above the form. */
  message: string;
  /** User-facing text keyed by form field name. */
  fieldErrors: Record<string, string>;
  /** Fields to mark invalid that carry no inline text of their own. */
  invalidFields: string[];
  /** Optional follow-up for the form to render. */
  action?: AuthErrorAction;
}

// Deliberately permissive: the goal is to catch typos before a round trip, not
// to out-validate the server (zod's z.email() has the final say).
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const GENERIC_MESSAGE = "Something went wrong. Please try again.";
const CHECK_FIELDS_MESSAGE = "Please fix the highlighted fields and try again.";
// Sign-in failures are deliberately indistinguishable: the API answers
// "user not found", "no password on this account" and "wrong password" with the
// same 401 INVALID_EMAIL_OR_PASSWORD so it never confirms an email is
// registered. Keep this message just as vague.
const BAD_CREDENTIALS_MESSAGE = "The email or password you entered is incorrect.";
const DISABLED_ACCOUNT_MESSAGE =
  "This account has been disabled. Contact support if you think this is a mistake.";

function error(
  code: string,
  message: string,
  extra?: Partial<Omit<AuthFormError, "code" | "message">>,
): AuthFormError {
  return {
    code,
    message,
    fieldErrors: extra?.fieldErrors ?? {},
    invalidFields: extra?.invalidFields ?? [],
    ...(extra?.action ? { action: extra.action } : {}),
  };
}

/** A single field error, with the summary echoing the field's message. */
function fieldError(
  code: string,
  field: string,
  message: string,
  action?: AuthErrorAction,
): AuthFormError {
  return error(code, message, { fieldErrors: { [field]: message }, action });
}

interface RawError {
  code?: string;
  message?: string;
  status?: number;
  statusText?: string;
  /** Zod issues, as returned by apps/api's errorHandler for non-auth routes. */
  details?: { path: (string | number)[]; message: string }[];
}

function readRawError(cause: unknown): RawError {
  if (!cause || typeof cause !== "object") {
    return typeof cause === "string" ? { message: cause } : {};
  }
  // `{ data, error }` handed over whole instead of just its `error`.
  const source = ("error" in cause && cause.error && typeof cause.error === "object"
    ? cause.error
    : cause) as Record<string, unknown>;
  const raw: RawError = {};
  if (typeof source.code === "string") raw.code = source.code;
  if (typeof source.message === "string") raw.message = source.message;
  if (typeof source.status === "number") raw.status = source.status;
  if (typeof source.statusText === "string") raw.statusText = source.statusText;
  if (Array.isArray(source.details)) raw.details = source.details as RawError["details"];
  return raw;
}

function isNetworkFailure(cause: unknown, raw: RawError): boolean {
  // fetch rejects with a TypeError for every transport-level problem:
  // "Failed to fetch" (Chrome), "NetworkError…" (Firefox), "Load failed" (Safari).
  if (cause instanceof TypeError) return true;
  // status 0 / "Fetch Error" is better-fetch's shape when it does catch.
  return raw.status === 0 || raw.statusText === "Fetch Error";
}

function isTimeout(cause: unknown): boolean {
  return (
    (typeof DOMException !== "undefined" &&
      cause instanceof DOMException &&
      (cause.name === "TimeoutError" || cause.name === "AbortError")) ||
    (cause instanceof Error && cause.name === "AbortError")
  );
}

function isOffline(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

/**
 * better-call rejects a malformed request body with a 400 whose message reads
 * `[body.email] Invalid input: expected string, received undefined`, joined by
 * "; " when several fields are wrong. The `issues` array never makes it into the
 * response, so the field names have to come from the message itself.
 */
function fromValidationMessage(message: string, flow: AuthFlow): AuthFormError {
  const fields = [...message.matchAll(/\[(?:body|query)\.([A-Za-z0-9_]+)/g)].map(
    (match) => match[1] as string,
  );
  const fieldErrors: Record<string, string> = {};
  for (const field of fields) {
    fieldErrors[field] = missingFieldMessage(field, flow);
  }
  if (Object.keys(fieldErrors).length === 0) {
    return error("VALIDATION_ERROR", CHECK_FIELDS_MESSAGE);
  }
  const messages = Object.values(fieldErrors);
  return error("VALIDATION_ERROR", messages.length === 1 ? (messages[0] as string) : CHECK_FIELDS_MESSAGE, {
    fieldErrors,
  });
}

function missingFieldMessage(field: string, flow: AuthFlow): string {
  switch (field) {
    case "email":
      return "Enter a valid email address.";
    case "password":
      return flow === "signUp" ? "Choose a password." : "Enter your password.";
    case "name":
      return "Enter your name.";
    default:
      return "This field is required.";
  }
}

/** Zod issues from apps/api's errorHandler (`{ error, details }`, status 422). */
function fromZodDetails(details: NonNullable<RawError["details"]>, flow: AuthFlow): AuthFormError {
  const fieldErrors: Record<string, string> = {};
  for (const issue of details) {
    const key = issue.path[issue.path.length - 1];
    if (key === undefined) continue;
    fieldErrors[String(key)] = issue.message || missingFieldMessage(String(key), flow);
  }
  return error("VALIDATION_ERROR", CHECK_FIELDS_MESSAGE, { fieldErrors });
}

function fromSignInCode(code: string): AuthFormError | null {
  switch (code) {
    // The last three are never reached from /sign-in/email (the API collapses
    // them into INVALID_EMAIL_OR_PASSWORD), but they share the same copy so a
    // future backend change can't turn one into an account-existence oracle.
    case "INVALID_EMAIL_OR_PASSWORD":
    case "USER_NOT_FOUND":
    case "INVALID_USER":
    case "CREDENTIAL_ACCOUNT_NOT_FOUND":
      return error(code, BAD_CREDENTIALS_MESSAGE, {
        invalidFields: ["email", "password"],
        action: "forgotPassword",
      });
    case "EMAIL_NOT_VERIFIED":
      return error(
        code,
        "Your email address isn't verified yet. Check your inbox for the verification link.",
        { action: "verifyEmail" },
      );
    case "BANNED_USER":
    case "USER_BANNED":
      return error(code, DISABLED_ACCOUNT_MESSAGE);
    case "INVALID_EMAIL":
      return fieldError(code, "email", "Enter a valid email address.");
    case "INVALID_PASSWORD":
      return fieldError(code, "password", "Enter your password.");
    case "SESSION_EXPIRED":
    case "INVALID_TOKEN":
    case "TOKEN_EXPIRED":
      return error(code, "Your session has expired. Please sign in again.");
    case "FAILED_TO_CREATE_SESSION":
      return error(code, "We couldn't start your session. Please try again.", {
        action: "retry",
      });
    case "EMAIL_PASSWORD_DISABLED":
      return error(
        code,
        "Signing in with an email and password is unavailable right now. Try Google or GitHub instead.",
      );
    default:
      return null;
  }
}

function fromSignUpCode(code: string): AuthFormError | null {
  switch (code) {
    // Only reachable while emailAndPassword.requireEmailVerification is off
    // (i.e. local development). With it on — production and test — the API
    // answers a duplicate sign-up with a synthetic success instead, so this
    // never leaks account existence where the backend intends to hide it.
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return fieldError(
        code,
        "email",
        "An account with this email already exists.",
        "login",
      );
    case "PASSWORD_TOO_SHORT":
      return fieldError(
        code,
        "password",
        `Use at least ${MIN_PASSWORD_LENGTH} characters.`,
      );
    case "PASSWORD_TOO_LONG":
      return fieldError(
        code,
        "password",
        `Use ${MAX_PASSWORD_LENGTH} characters or fewer.`,
      );
    case "INVALID_PASSWORD":
      return fieldError(code, "password", "Choose a password.");
    case "INVALID_EMAIL":
      return fieldError(code, "email", "Enter a valid email address.");
    case "FAILED_TO_CREATE_USER":
      return error(code, "We couldn't create your account. Please try again.", {
        action: "retry",
      });
    case "FAILED_TO_CREATE_SESSION":
      return error(
        code,
        "Your account was created, but we couldn't sign you in. Try signing in.",
        { action: "login" },
      );
    case "BANNED_USER":
    case "USER_BANNED":
      return error(code, DISABLED_ACCOUNT_MESSAGE);
    case "EMAIL_PASSWORD_SIGN_UP_DISABLED":
      return error(
        code,
        "Creating an account with an email and password is unavailable right now. Try Google or GitHub instead.",
      );
    case "FIELD_NOT_ALLOWED":
      return error(code, CHECK_FIELDS_MESSAGE);
    default:
      return null;
  }
}

/**
 * Normalizes anything an auth call can produce — a better-auth `error` object,
 * a thrown network error, or an unexpected value — into form-ready copy.
 */
export function normalizeAuthError(cause: unknown, flow: AuthFlow): AuthFormError {
  const raw = readRawError(cause);

  if (isTimeout(cause)) {
    return error("REQUEST_TIMEOUT", "The request timed out. Please try again.", {
      action: "retry",
    });
  }
  if (isNetworkFailure(cause, raw)) {
    return isOffline()
      ? error("NETWORK_OFFLINE", "You appear to be offline. Reconnect and try again.", {
          action: "retry",
        })
      : error(
          "NETWORK_ERROR",
          "Couldn't reach the server. Check your connection and try again.",
          { action: "retry" },
        );
  }

  const status = raw.status;
  if (status !== undefined && status >= 500) {
    return error("SERVER_ERROR", "Something went wrong on our end. Please try again in a moment.", {
      action: "retry",
    });
  }
  if (status === 429) {
    return error("RATE_LIMITED", "Too many attempts. Please wait a minute and try again.");
  }

  if (raw.code) {
    const mapped = flow === "signUp" ? fromSignUpCode(raw.code) : fromSignInCode(raw.code);
    if (mapped) return mapped;
    if (raw.code === "VALIDATION_ERROR") {
      return fromValidationMessage(raw.message ?? "", flow);
    }
    // An unmapped code still gets friendly copy; log it so the gap is findable.
    // Unguarded by NODE_ENV on purpose: it only fires when the API returns a
    // code this module doesn't know, which is exactly when someone debugging a
    // production report needs to see it, and it logs no user data.
    // eslint-disable-next-line no-console
    console.warn(`[auth] unmapped ${flow} error code: ${raw.code}`, raw.message);
  }

  if (raw.details?.length) {
    return fromZodDetails(raw.details, flow);
  }

  // 404/503 usually means the /api/auth proxy or the API process is down, which
  // reads to the user the same as any other outage.
  if (status === 404 || status === 503) {
    return error(
      "SERVICE_UNAVAILABLE",
      "We couldn't reach the authentication service. Please try again shortly.",
      { action: "retry" },
    );
  }
  if (status === 400 || status === 422) {
    return error("BAD_REQUEST", CHECK_FIELDS_MESSAGE);
  }
  if (status === 401 || status === 403) {
    return flow === "signIn"
      ? error("UNAUTHORIZED", BAD_CREDENTIALS_MESSAGE, {
          invalidFields: ["email", "password"],
          action: "forgotPassword",
        })
      : error("FORBIDDEN", "We couldn't complete your sign-up. Please try again.");
  }

  return error("UNKNOWN_ERROR", GENERIC_MESSAGE, { action: "retry" });
}

/** Client-side checks for the sign-in form, mirroring the API's own rules. */
export function validateSignInForm(values: {
  email: string;
  password: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const email = values.email.trim();

  if (!email) errors.email = "Email is required.";
  else if (!EMAIL_PATTERN.test(email)) errors.email = "Enter a valid email address.";

  if (!values.password) errors.password = "Password is required.";

  return errors;
}

/** Client-side checks for the sign-up form, mirroring the API's own rules. */
export function validateSignUpForm(values: {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const email = values.email.trim();

  if (!values.name.trim()) errors.name = "Name is required.";

  if (!email) errors.email = "Email is required.";
  else if (!EMAIL_PATTERN.test(email)) errors.email = "Enter a valid email address.";

  if (!values.password) {
    errors.password = "Password is required.";
  } else if (values.password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  } else if (values.password.length > MAX_PASSWORD_LENGTH) {
    errors.password = `Use ${MAX_PASSWORD_LENGTH} characters or fewer.`;
  } else if (!values.password.trim()) {
    errors.password = "Password can't be only spaces.";
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = "Confirm your password.";
  } else if (values.password !== values.confirmPassword) {
    errors.confirmPassword = "Passwords don't match.";
  }

  return errors;
}
