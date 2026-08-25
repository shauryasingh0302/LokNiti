## Goal

Implement **all backend APIs properly in the existing frontend codebase**.

Do not blindly create API calls. First inspect the existing frontend and backend/API definitions, understand the contracts, and then integrate every required API into the correct frontend flows.

### 1. Audit the Existing Codebase

Before changing anything:

* Inspect the complete frontend structure.
* Identify the framework, routing, state management, API/client architecture, authentication flow, forms, components, hooks, and existing API utilities.
* Find every existing API call.
* Find every API endpoint available from the backend/API specification.
* Identify frontend features that currently use:

  * Mock data
  * Hardcoded data
  * Fake delays
  * Static JSON
  * Placeholder functions
  * TODO API calls
  * Incomplete API integrations
* Identify APIs that are implemented but incorrectly consumed.
* Do not rewrite working architecture unnecessarily.

### 2. Verify Every API Contract

For every endpoint, verify:

* HTTP method
* URL/path
* Path parameters
* Query parameters
* Request body
* Headers
* Authentication requirements
* Content type
* Response structure
* Pagination
* Sorting/filtering
* Success status codes
* Error responses
* Validation errors
* Nullable/optional fields
* Required fields
* File upload/download requirements

Do not assume the API response shape.

If backend API documentation, generated types, OpenAPI definitions, route definitions, or existing backend code are available, use them as the source of truth.

### 3. Create a Proper API Layer

Centralize API communication instead of scattering raw `fetch`/HTTP calls throughout components.

Use a reusable structure such as:

```text
src/
  api/
    client/
    endpoints/
    types/
  features/
    <feature>/
      api/
      hooks/
      components/
  hooks/
  lib/
```

Adapt this structure to the existing project instead of forcing a new architecture.

The API layer should handle:

* Base URL
* Authentication
* Request headers
* Serialization
* Response parsing
* Error normalization
* Request cancellation where appropriate
* Common API configuration
* Typed requests/responses

### 4. Integrate Every API With the Correct UI

For every backend capability:

1. Find the corresponding frontend feature.
2. Connect the correct API.
3. Replace mock/static data where appropriate.
4. Pass real API data through the existing state/data flow.
5. Implement loading states.
6. Implement empty states.
7. Implement error states.
8. Handle successful mutations correctly.
9. Refresh/revalidate affected data when required.
10. Ensure UI state stays consistent after mutations.

Do not create duplicate API calls when an existing reusable hook/service can be used.

### 5. Handle CRUD Correctly

For every CRUD feature, verify:

```text
GET    → list/detail
POST   → create
PUT/PATCH → update
DELETE → delete
```

Make sure the UI actually reflects mutations.

For example:

```text
Create
  ↓
API request
  ↓
success
  ↓
update/revalidate frontend state
  ↓
UI reflects new entity
```

Do the same for update and delete operations.

### 6. Authentication

Audit the complete authentication flow.

Verify:

* Login
* Signup
* Logout
* Session restoration
* Token handling
* Refresh token handling if applicable
* Protected routes
* Unauthorized responses
* Expired sessions
* User identity retrieval
* Authenticated API requests

Do not expose secrets or sensitive credentials in frontend code.

### 7. Forms & Validation

For every form connected to an API:

* Match frontend fields with backend fields.
* Validate required fields.
* Match backend validation constraints where possible.
* Properly serialize request bodies.
* Display API validation errors next to the relevant fields.
* Prevent duplicate submissions.
* Disable/indicate loading during mutations.
* Reset/update form state after successful operations.

### 8. Query Parameters & Pagination

Check every endpoint that supports:

* Pagination
* Search
* Filters
* Sorting
* Date ranges
* Status filters
* Cursor pagination

Ensure frontend state correctly maps to the backend API.

Do not implement fake client-side pagination when the backend provides server-side pagination.

### 9. Error Handling

Create consistent handling for:

```text
400 → invalid request
401 → unauthenticated
403 → forbidden
404 → not found
409 → conflict
422 → validation error
429 → rate limited
500+ → server error
network failure → connection error
timeout → timeout state
```

Do not simply swallow errors.

Show useful user-facing messages while keeping technical details out of the UI.

### 10. Loading & Race Conditions

Audit asynchronous flows for:

* Duplicate requests
* Stale responses
* Race conditions
* Updating unmounted components
* Requests triggered unnecessarily
* Repeated requests caused by renders
* Mutation/loading state inconsistencies

Use the project's existing data-fetching solution if one exists.

### 11. Caching & Revalidation

If the project uses React Query, SWR, RTK Query, Zustand, Redux, or another state/data layer:

* Follow the existing architecture.
* Configure appropriate cache keys.
* Invalidate affected queries after mutations.
* Avoid unnecessary refetching.
* Prevent stale UI after create/update/delete operations.

Do not introduce another state-management library unless absolutely necessary.

### 12. File APIs

If APIs involve files:

* Correctly construct `FormData`.
* Do not manually set the multipart boundary.
* Handle upload progress if the existing UX requires it.
* Handle download responses correctly.
* Handle file type/size validation.
* Handle upload failures and retries appropriately.

### 13. Types

Ensure API contracts are properly typed.

Create/reuse types for:

```text
Request
Response
Params
Query parameters
Pagination
Errors
Entities
Mutation payloads
```

Avoid:

```typescript
any
```

unless there is a genuinely unavoidable reason.

If API-generated types already exist, use them instead of duplicating definitions.

### 14. Remove Fake Implementations

Search for and evaluate:

```text
mock
dummy
fake
placeholder
TODO
FIXME
setTimeout
hardcoded arrays
static JSON
fake API responses
console.log
temporary fallback data
```

Replace them with real API integrations where the backend supports the functionality.

Do not remove legitimate development fixtures/tests.

### 15. API-to-UI Mapping Audit

Create an internal checklist while implementing:

```text
Endpoint
→ Frontend feature
→ API client
→ Hook/service
→ Component
→ Loading state
→ Empty state
→ Error state
→ Success state
→ Mutation synchronization
```

Every required endpoint should have a clear frontend consumer.

Also identify backend APIs that currently have **no frontend consumer** and determine whether they are intentionally unused or missing from the UI.

### 16. Security

Check for:

* Tokens accidentally stored insecurely
* Secrets in frontend environment variables
* Sensitive API responses exposed unnecessarily
* Authorization assumptions made only on the client
* User IDs or permissions trusted without backend enforcement
* Unsafe URL construction
* Sensitive data logged to the console

Never move backend security responsibilities into the frontend.

### 17. Production-Grade Requirements

The final implementation must:

* Reuse existing architecture.
* Avoid unnecessary rewrites.
* Avoid duplicated API logic.
* Avoid unnecessary dependencies.
* Use clean abstractions.
* Use strong typing.
* Handle real API failures.
* Handle loading and empty states.
* Be maintainable.
* Be consistent across features.
* Work with the existing authentication system.
* Preserve existing UI/UX unless API integration requires changes.

### 18. Verification

After implementation:

1. Run the project.
2. Run type checking.
3. Run linting.
4. Run existing tests.
5. Build the production application.
6. Check browser/network requests.
7. Verify request payloads.
8. Verify response handling.
9. Test success and failure paths.
10. Check authentication-protected APIs.
11. Check mutations and subsequent UI state.
12. Search again for remaining mock/API placeholders.

Do not consider the work complete merely because the application compiles.

### Final Audit

At the end, report:

```text
API Integration Summary

Implemented:
- ...

Already correctly implemented:
- ...

Fixed:
- ...

Previously mocked:
- ...

Missing backend/API contracts:
- ...

Backend APIs with no frontend consumer:
- ...

Potential backend issues:
- ...

Potential frontend issues:
- ...

Validation:
- Typecheck: PASS/FAIL
- Lint: PASS/FAIL
- Tests: PASS/FAIL
- Production build: PASS/FAIL
```

### Important Rules

* **Inspect first, modify second.**
* Do not guess API contracts.
* Do not invent endpoints.
* Do not change backend behavior unless explicitly required.
* Do not rewrite unrelated frontend code.
* Do not replace existing architecture just for personal preference.
* Do not mark an API as integrated merely because a request function exists.
* Trace each API all the way from **endpoint → data layer → state → UI → user interaction**.
* Fix integration issues discovered during the audit.
* Keep the final implementation production-grade and reusable.
