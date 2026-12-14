# CSE 134B - Homework 5: Web Components, APIs, and Static Site Generation

## Static Site Generator Exercise (Part 4)
- **Exercise Folder:** `ssg-exercise/`
- **Pages to Preview:** `index.html` (Home) and `projects.html` (Projects), built with Astro using a shared `Footer.astro` component.
- See `ssg-exercise/README.md` for installation, build, and local preview instructions.

## Web Component Design Note (`<useless-fact-panel>`)
- **Visitor Goal:** A visitor browsing `experiments.html` wants to fetch an interesting random or daily trivia fact on demand without reloading the page, and optionally toggle the panel between an expanded view (showing source and language metadata) and a compact view that persists across page reloads.
- **Action-to-DOM Trace:**
  1. **Control Trigger:** The visitor chooses `Random Fact` or `Today's Fact` from the labeled `<select>` inside `<useless-fact-panel>` and activates the `"Get Live Fact"` button.
  2. **Loading State:** The handler disables the button and `<select>` to prevent duplicate requests and updates the `role="status"` live region to `"Loading a random fact from Useless Facts API..."` (or `"Loading today's fact..."`).
  3. **API Request & Validation:** `fetch()` sends an HTTP `GET` request with `Accept: application/json` to `https://uselessfacts.jsph.pl/api/v2/facts/random?language=en` (or `/today`). The code verifies `response.ok`, parses JSON, and checks that `data.text` is a non-empty string.
  4. **Success vs. Failure Update:** On success, `textContent` updates the fact paragraph and metadata line safely without HTML injection, re-enables the controls, and announces `"Loaded a new random fact successfully."` in the status element. If the network is offline or the response is invalid, the `catch` block preserves the previously displayed fact, re-enables the controls for immediate retry, and updates the status area with a clear error message.