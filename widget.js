/*
 * Name: Dylan Williams
 * Repository: https://github.com/dywilliams/cse134-hw5
 * Parts 1-3: <useless-fact-panel> Web Component
 * - DOM-constructed interface with mode selector, internal fetch button, and role="status" feedback
 * - Observed "compact" attribute toggled by an external page button and persisted in localStorage
 * - Async fetch() integration with Useless Facts API (random & today endpoints) with defensive checks
 */

const SAMPLE_FACTS = [
  {
    text: "Honey never spoils. Archaeologists have found pots of honey in ancient Egyptian tombs that are over 3,000 years old and still edible.",
    source: "Local Sample Archive",
    language: "en"
  },
  {
    text: "Octopuses have three hearts, nine brains, and blue blood.",
    source: "Local Sample Archive",
    language: "en"
  }
];

const API_ENDPOINTS = {
  random: "https://uselessfacts.jsph.pl/api/v2/facts/random?language=en",
  today: "https://uselessfacts.jsph.pl/api/v2/facts/today?language=en"
};

const PANEL_STORAGE_KEY = "hw5-useless-fact-panel-mode";

class UselessFactPanel extends HTMLElement {
  static get observedAttributes() {
    return ["compact"];
  }

  constructor() {
    super();
    this.sampleIndex = 0;
    this.isInitialized = false;
  }

  connectedCallback() {
    if (this.isInitialized) {
      return;
    }
    this.isInitialized = true;
    this.buildInterface();
    this.renderFact(SAMPLE_FACTS[this.sampleIndex], "Showing local sample fact 1 of 2.");
    this.syncCompactState();
  }

  attributeChangedCallback(name) {
    if (name === "compact" && this.isInitialized) {
      this.syncCompactState();
    }
  }

  buildInterface() {
    this.textContent = "";

    const container = document.createElement("div");
    container.className = "fact-panel-inner";

    const headerRow = document.createElement("div");
    headerRow.className = "fact-panel-header";

    const heading = document.createElement("h4");
    heading.className = "fact-panel-title";
    heading.textContent = "Useless Facts Explorer";

    this.modeBadge = document.createElement("span");
    this.modeBadge.className = "fact-panel-badge";

    headerRow.appendChild(heading);
    headerRow.appendChild(this.modeBadge);

    const controlRow = document.createElement("div");
    controlRow.className = "fact-panel-controls";

    const selectLabel = document.createElement("label");
    selectLabel.setAttribute("for", "fact-endpoint-select");
    selectLabel.textContent = "Fact type:";

    this.modeSelect = document.createElement("select");
    this.modeSelect.id = "fact-endpoint-select";
    this.modeSelect.name = "factMode";

    const randomOption = document.createElement("option");
    randomOption.value = "random";
    randomOption.textContent = "Random Fact";

    const todayOption = document.createElement("option");
    todayOption.value = "today";
    todayOption.textContent = "Today's Fact";

    this.modeSelect.appendChild(randomOption);
    this.modeSelect.appendChild(todayOption);

    this.fetchButton = document.createElement("button");
    this.fetchButton.type = "button";
    this.fetchButton.className = "fact-panel-button";
    this.fetchButton.textContent = "Get Live Fact";

    controlRow.appendChild(selectLabel);
    controlRow.appendChild(this.modeSelect);
    controlRow.appendChild(this.fetchButton);

    const displayBox = document.createElement("div");
    displayBox.className = "fact-panel-display";

    this.factTextEl = document.createElement("p");
    this.factTextEl.className = "fact-panel-text";

    this.factDetailsEl = document.createElement("p");
    this.factDetailsEl.className = "fact-panel-details";

    displayBox.appendChild(this.factTextEl);
    displayBox.appendChild(this.factDetailsEl);

    this.statusEl = document.createElement("p");
    this.statusEl.className = "fact-panel-status";
    this.statusEl.setAttribute("role", "status");
    this.statusEl.setAttribute("aria-live", "polite");

    container.appendChild(headerRow);
    container.appendChild(controlRow);
    container.appendChild(displayBox);
    container.appendChild(this.statusEl);

    this.appendChild(container);

    this.fetchButton.addEventListener("click", () => {
      this.fetchFact();
    });
  }

  syncCompactState() {
    const isCompact = this.hasAttribute("compact");
    if (this.factDetailsEl) {
      this.factDetailsEl.hidden = isCompact;
    }
    if (this.modeBadge) {
      this.modeBadge.textContent = isCompact ? "Compact View" : "Expanded View";
    }
  }

  renderFact(factData, statusMessage) {
    this.factTextEl.textContent = factData.text;
    const sourceLabel = factData.source ? factData.source : "Useless Facts API";
    const langLabel = factData.language ? factData.language.toUpperCase() : "EN";
    this.factDetailsEl.textContent = `Source: ${sourceLabel} · Language: ${langLabel}`;
    this.setStatus(statusMessage, false);
  }

  setStatus(message, isError) {
    this.statusEl.textContent = message;
    this.statusEl.classList.toggle("is-error", Boolean(isError));
  }

  async fetchFact() {
    const selectedMode = this.modeSelect.value === "today" ? "today" : "random";
    const endpoint = API_ENDPOINTS[selectedMode];

    this.fetchButton.disabled = true;
    this.modeSelect.disabled = true;
    this.setStatus(
      selectedMode === "today"
        ? "Loading today's fact from Useless Facts API..."
        : "Loading a random fact from Useless Facts API...",
      false
    );

    try {
      const response = await fetch(endpoint, {
        headers: { Accept: "application/json" }
      });

      if (!response.ok) {
        throw new Error(`HTTP status ${response.status}`);
      }

      const data = await response.json();

      if (typeof data?.text !== "string" || data.text.trim().length === 0) {
        throw new Error("Unexpected response format: missing fact text.");
      }

      const safeSource = typeof data.source === "string" && data.source.trim().length > 0
        ? data.source.trim()
        : "Useless Facts API";
      const safeLanguage = typeof data.language === "string" && data.language.trim().length > 0
        ? data.language.trim()
        : "en";

      this.renderFact(
        {
          text: data.text.trim(),
          source: safeSource,
          language: safeLanguage
        },
        selectedMode === "today"
          ? "Loaded today's fact successfully."
          : "Loaded a new random fact successfully."
      );
    } catch (error) {
      const reason = error instanceof Error ? error.message : "Network error";
      this.setStatus(
        `Could not load live fact (${reason}). Check your connection and click "Get Live Fact" to retry.`,
        true
      );
    } finally {
      this.fetchButton.disabled = false;
      this.modeSelect.disabled = false;
    }
  }
}

customElements.define("useless-fact-panel", UselessFactPanel);

// External page control & localStorage preference persistence
(function initPanelModeControl() {
  const panel = document.querySelector("#fact-panel");
  const toggleButton = document.querySelector("#toggle-panel-mode");

  if (!panel || !toggleButton) {
    return;
  }

  function readSavedMode() {
    try {
      const stored = localStorage.getItem(PANEL_STORAGE_KEY);
      if (stored === "compact" || stored === "expanded") {
        return stored;
      }
    } catch (error) {
      console.warn("Could not read panel layout preference from localStorage.");
    }
    return "expanded";
  }

  function saveMode(mode) {
    try {
      localStorage.setItem(PANEL_STORAGE_KEY, mode);
    } catch (error) {
      console.warn("Could not save panel layout preference to localStorage.");
    }
  }

  function applyMode(mode) {
    const isCompact = mode === "compact";
    panel.toggleAttribute("compact", isCompact);
    toggleButton.textContent = isCompact ? "Switch to Expanded View" : "Switch to Compact View";
    toggleButton.setAttribute("aria-pressed", String(isCompact));
  }

  // Reveal external toggle button once JS is available
  toggleButton.hidden = false;

  // Restore saved preference (or default to expanded)
  const initialMode = readSavedMode();
  applyMode(initialMode);

  toggleButton.addEventListener("click", () => {
    const nextMode = panel.hasAttribute("compact") ? "expanded" : "compact";
    applyMode(nextMode);
    saveMode(nextMode);
  });
})();