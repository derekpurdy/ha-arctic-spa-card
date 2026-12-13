const DEFAULT_ENTITIES = {
  temperature: "sensor.arctic_spa_temperature",
  setpoint: "sensor.arctic_spa_setpoint",
  temperatureControl: "number.arctic_spa_temperature_setpoint",
  ph: "sensor.arctic_spa_ph",
  phStatus: "sensor.arctic_spa_ph_status",
  orp: "sensor.arctic_spa_orp",
  orpStatus: "sensor.arctic_spa_orp_status",
  filterStatus: "sensor.arctic_spa_filter_status",
  filtrationDuration: "sensor.arctic_spa_filtration_duration",
  filtrationFrequency: "sensor.arctic_spa_filtration_frequency",
  power: "sensor.spa_power",
  problem: "binary_sensor.spa_problem",
  pump1State: "sensor.arctic_spa_pump_1_state",
  pump2State: "sensor.arctic_spa_pump_2_state",
  pump3State: "sensor.arctic_spa_pump_3_state",
  errors: "sensor.arctic_spa_errors",
  connected: "binary_sensor.arctic_spa_connected",
  spaboyConnected: "binary_sensor.arctic_spa_spaboy_connected",
  spaboyProducing: "binary_sensor.arctic_spa_spaboy_producing",
  filterSuspension: "binary_sensor.arctic_spa_filter_suspension",
  lights: "switch.arctic_spa_lights",
  pump1: "switch.arctic_spa_pump_1_jets",
  pump2: "switch.arctic_spa_pump_2_jets",
  pump3: "switch.arctic_spa_pump_3_jets",
  boost: "switch.arctic_spa_boost_mode",
};

const ENTITY_FIELDS = [
  ["temperature", "sensor"],
  ["setpoint", "sensor"],
  ["temperatureControl", "number"],
  ["ph", "sensor"],
  ["phStatus", "sensor"],
  ["orp", "sensor"],
  ["orpStatus", "sensor"],
  ["filterStatus", "sensor"],
  ["filtrationDuration", "sensor"],
  ["filtrationFrequency", "sensor"],
  ["power", "sensor"],
  ["problem", "binary_sensor"],
  ["easyMode", "button"],
  ["pump1State", "sensor"],
  ["pump2State", "sensor"],
  ["pump3State", "sensor"],
  ["pump4State", "sensor"],
  ["pump5State", "sensor"],
  ["errors", "sensor"],
  ["connected", "binary_sensor"],
  ["spaboyConnected", "binary_sensor"],
  ["spaboyProducing", "binary_sensor"],
  ["filterSuspension", "binary_sensor"],
  ["lights", "switch"],
  ["pump1", "switch"],
  ["pump2", "switch"],
  ["pump3", "switch"],
  ["pump4", "switch"],
  ["pump5", "switch"],
  ["boost", "switch"],
];
const ENTITY_FIELD_KEYS = new Set(ENTITY_FIELDS.map(([name]) => name));

const CHEMISTRY_COLOR_SEGMENTS = {
  ph: [
    { from: 6.2, color: "#db4437" },
    { from: 6.8, color: "#ffa600" },
    { from: 7.2, color: "#43a047" },
    { from: 7.8, color: "#ffa600" },
    { from: 8.2, color: "#db4437" },
  ],
  orp: [
    { from: 350, color: "#db4437" },
    { from: 400, color: "#ffa600" },
    { from: 500, color: "#43a047" },
    { from: 750, color: "#ffa600" },
    { from: 900, color: "#db4437" },
  ],
};

const ESCAPE_HTML = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

const CONFIG_LABELS = {
  title: "Card title",
  pumpCount: "Number of pumps",
  temperature: "Current temperature",
  setpoint: "Setpoint sensor",
  temperatureControl: "Temperature control",
  ph: "pH reading",
  phStatus: "pH status",
  orp: "ORP reading",
  orpStatus: "ORP status",
  filterStatus: "Filter status",
  filtrationDuration: "Filtration duration",
  filtrationFrequency: "Filtration frequency",
  power: "Power sensor",
  problem: "Problem sensor",
  pump1State: "Pump 1 state",
  pump2State: "Pump 2 state",
  pump3State: "Pump 3 state",
  pump4State: "Pump 4 state",
  pump5State: "Pump 5 state",
  errors: "Active errors",
  connected: "Spa connection",
  spaboyConnected: "SpaBoy connection",
  spaboyProducing: "SpaBoy producing",
  filterSuspension: "Filter suspension",
  lights: "Lights switch",
  pump1: "Pump 1 switch",
  pump2: "Pump 2 switch",
  pump3: "Pump 3 switch",
  pump4: "Pump 4 switch",
  pump5: "Pump 5 switch",
  boost: "Boost mode switch",
  easyMode: "Spa Easy Mode button",
};

class ArcticSpaCard extends HTMLElement {
  static getConfigElement() {
    return document.createElement("arctic-spa-card-editor");
  }

  static getConfigForm() {
    const entityFields = ENTITY_FIELDS.map(([name, domain]) => ({
      name,
      selector: { entity: { domain } },
    }));

    return {
      schema: [
        { name: "title", selector: { text: {} } },
        {
          name: "pumpCount",
          default: 3,
          selector: { number: { min: 1, max: 5, step: 1, mode: "slider" } },
        },
        ...entityFields,
      ],
      computeLabel: (schema) => CONFIG_LABELS[schema.name],
      computeHelper: (schema) =>
        schema.name === "pumpCount"
          ? "Choose 1 to 5 pump controls. The integration provides entities for up to three."
          : schema.name === "easyMode"
            ? "Optional button for Spa Easy Mode. Defaults to button.spa_easy_mode when available."
            : ENTITY_FIELD_KEYS.has(schema.name)
              ? "Leave blank to use the default Arctic Spa entity."
              : undefined,
    };
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = {};
    this._hass = undefined;
    this._error = "";
    this._activeTab = "controls";
    this._handleClick = this._handleClick.bind(this);
  }

  setConfig(config) {
    if (!config || typeof config !== "object" || Array.isArray(config)) {
      throw new Error("Provide a valid Arctic Spa card configuration.");
    }
    if (
      config.pumpCount !== undefined &&
      (!Number.isInteger(config.pumpCount) || config.pumpCount < 1 || config.pumpCount > 5)
    ) {
      throw new Error("Pump count must be an integer from 1 to 5.");
    }

    this._config = config;
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  get hass() {
    return this._hass;
  }

  getCardSize() {
    return 6;
  }

  _escape(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ESCAPE_HTML[character]);
  }

  _entities() {
    const configured = this._config.entities;
    const entities = { ...DEFAULT_ENTITIES };
    if (this._hass?.states?.["button.spa_easy_mode"]) {
      entities.easyMode = "button.spa_easy_mode";
    }
    return configured && typeof configured === "object" && !Array.isArray(configured)
      ? { ...entities, ...configured }
      : entities;
  }

  _entity(key) {
    const entityId = this._entities()[key];
    return typeof entityId === "string" ? this._hass?.states?.[entityId] : undefined;
  }

  _value(key, fallback = "—") {
    const state = this._entity(key)?.state;
    return state && state !== "unknown" && state !== "unavailable" ? state : fallback;
  }

  _unit(key) {
    return this._entity(key)?.attributes?.unit_of_measurement ?? "";
  }

  _metric(key, title, icon, fallback = "—") {
    const value = this._value(key, fallback);
    const unit = this._unit(key);
    return `
      <div class="metric">
        <ha-icon icon="${icon}"></ha-icon>
        <div class="metric-copy">
          <span class="metric-label">${title}</span>
          <span class="metric-value">${this._escape(value)}${unit ? ` <small>${this._escape(unit)}</small>` : ""}</span>
        </div>
      </div>`;
  }

  _status(key) {
    const state = this._entity(key)?.state;
    if (!state || state === "unknown" || state === "unavailable") {
      return { label: "Unknown", className: "unknown" };
    }
    return state === "on"
      ? { label: "Connected", className: "online" }
      : { label: "Offline", className: "offline" };
  }

  _controlState(key, stateKey) {
    const entityId = this._entities()[key];
    const state = this._entity(key)?.state;
    const rawSensorState = stateKey ? this._entity(stateKey)?.state : undefined;
    const sensorState =
      typeof rawSensorState === "string" ? rawSensorState.trim().toLowerCase() : "";
    const sensorAvailable =
      sensorState !== "" && sensorState !== "unknown" && sensorState !== "unavailable";
    const isOn = state === "on" || (sensorAvailable && sensorState !== "off");
    const unavailable =
      !entityId || !this._entity(key) || state === "unavailable" || state === "unknown";
    const sensorLabel = { off: "Off", low: "Low", high: "High" }[sensorState];
    const stateLabel = unavailable
      ? "Unavailable"
      : (sensorLabel ?? (isOn ? "On" : "Off"));
    return { isOn, unavailable, stateLabel };
  }

  _control(key, title, icon, stateKey) {
    const { isOn, unavailable, stateLabel } = this._controlState(key, stateKey);
    return `
      <button class="control${isOn ? " active" : ""}" type="button"
        data-control="${key}" aria-pressed="${Boolean(isOn)}"
        aria-label="${title}: ${this._escape(stateLabel)}"${unavailable ? " disabled" : ""}>
        <ha-icon icon="${icon}"></ha-icon>
        <span>${title}</span>
        <span class="control-state">${this._escape(stateLabel)}</span>
      </button>`;
  }

  _lightControl() {
    const { isOn, unavailable, stateLabel } = this._controlState("lights");
    return `
      <div class="light-row">
        <div class="light-label"><ha-icon icon="mdi:lightbulb-outline"></ha-icon><span>Lights</span></div>
        <button class="light-toggle${isOn ? " active" : ""}" type="button" role="switch"
          data-control="lights" aria-checked="${Boolean(isOn)}"
          aria-label="Lights: ${this._escape(stateLabel)}"${unavailable ? " disabled" : ""}>
          <span class="light-toggle-thumb"></span>
          <span class="light-toggle-state">${this._escape(stateLabel)}</span>
        </button>
      </div>`;
  }

  _pumpControl(pumpNumber) {
    const key = `pump${pumpNumber}`;
    const { isOn, unavailable, stateLabel } = this._controlState(
      key,
      `${key}State`,
    );
    const title = `Pump ${pumpNumber}`;
    return `
      <button class="pump-button${isOn ? " active" : ""}" type="button"
        data-control="${key}" aria-pressed="${Boolean(isOn)}"
        aria-label="${title}: ${this._escape(stateLabel)}"
        title="${title}: ${this._escape(stateLabel)}"${unavailable ? " disabled" : ""}>
        <span class="pump-button-main"><span>${pumpNumber}</span><ha-icon icon="mdi:waves" aria-hidden="true"></ha-icon></span>
        <span class="pump-state">${this._escape(stateLabel)}</span>
      </button>`;
  }

  _spaIllustration() {
    const entityId = this._entities().easyMode;
    const entity = this._entity("easyMode");
    const available = entityId && entity && entity.state !== "unavailable";
    if (!available) {
      return `<div class="spa-illustration" aria-hidden="true"><ha-icon icon="mdi:hot-tub"></ha-icon></div>`;
    }
    return `
      <button class="spa-illustration spa-illustration-button" type="button"
        data-button-press="easyMode" aria-label="Activate Spa Easy Mode"
        title="Activate Spa Easy Mode">
        <ha-icon icon="mdi:hot-tub" aria-hidden="true"></ha-icon>
        <span class="spa-illustration-label" aria-hidden="true">EZ</span>
      </button>`;
  }

  _render() {
    if (!this.shadowRoot || !this._config) return;

    const connection = this._status("connected");
    const current = this._value("temperature", "Unavailable");
    const setpointEntity = this._entity("temperatureControl");
    const setpoint = setpointEntity ?? this._entity("setpoint");
    const targetValue = setpoint?.state;
    const targetAvailable =
      targetValue !== undefined && targetValue !== "unknown" && targetValue !== "unavailable";
    const target = targetAvailable ? Number(targetValue) : 0;
    const min = Number(setpoint?.attributes?.min ?? setpoint?.attributes?.native_min_value ?? 59);
    const max = Number(setpoint?.attributes?.max ?? setpoint?.attributes?.native_max_value ?? 104);
    const step = Number(setpoint?.attributes?.step ?? setpoint?.attributes?.native_step ?? 1);
    const currentValue = Number(current);
    const progress =
      targetAvailable && Number.isFinite(target) && Number.isFinite(currentValue) && max > min
        ? Math.round(Math.max(0, Math.min(1, (currentValue - min) / (max - min))) * 75)
        : 0;
    const dialLabels = Array.from({ length: 5 }, (_, index) => {
      const fraction = index / 4;
      const angle = ((225 + fraction * 270) * Math.PI) / 180;
      const x = 50 + Math.sin(angle) * 53;
      const y = 50 - Math.cos(angle) * 53;
      const rawValue = min + (max - min) * fraction;
      const value =
        index === 0 ? min : index === 4 ? max : Math.round(rawValue);
      return `<span class="dial-label" style="left: ${x}%; top: ${y}%">${this._escape(value)}</span>`;
    }).join("");
    const errors = this._value("errors", "None");
    const hasErrors = errors !== "None" && errors !== "—" && errors !== "";
    const spaboyProducing = this._value("spaboyProducing", "unknown");
    const sanitizerStatus =
      spaboyProducing === "on" ? "producing" : spaboyProducing === "off" ? "idle" : "unavailable";
    const powerState = this._value("power", "Unavailable");
    const powerEntityId = this._entities().power;
    const powerDisplay =
      powerState === "Unavailable" ? powerState : `${powerState} ${this._unit("power") || "W"}`;
    const spaboyConnectedStatus = this._value("spaboyConnected", "unknown");
    const spaboyConnectedEntityId = this._entities().spaboyConnected;
    const filterSuspensionStatus = this._value("filterSuspension", "unknown");
    const filterSuspensionEntityId = this._entities().filterSuspension;
    const problemState = this._entity("problem")?.state;
    const problemEntityId = this._entities().problem;
    const problemStatus =
      problemState === "off" ? "OK" : problemState === "on" ? "Detected" : "Unavailable";
    const title = this._escape(this._config.title || "Arctic Spa");
    const isWaterCare = this._activeTab === "water-care";
    const pumpCount = this._config.pumpCount ?? 3;
    const entityOverrides = this._config.entities;
    const pumpControls = Array.from({ length: pumpCount }, (_, index) => {
      const pumpNumber = index + 1;
      const pumpKey = `pump${pumpNumber}`;
      if (
        entityOverrides &&
        typeof entityOverrides === "object" &&
        !Array.isArray(entityOverrides) &&
        entityOverrides[pumpKey] === null
      ) {
        return "";
      }
      return this._pumpControl(pumpNumber);
    }).join("");
    const controlView = `
      <section class="temperature-panel controls-temperature-panel">
        <div class="section-title"><ha-icon icon="mdi:thermometer"></ha-icon><h3>Temperature</h3></div>
        <div class="dial">
          <div class="dial-ring" style="--progress: ${progress}%"><div class="dial-center"></div></div>
          <div class="dial-scale" aria-hidden="true">${dialLabels}</div>
          <div class="dial-reading">
            <div class="current-temperature">${this._escape(current)}<small>${this._escape(this._unit("temperature") || "°F")}</small></div>
            <span class="target-temperature">Set to <strong>${targetAvailable ? this._escape(target) : "—"}${this._escape(this._unit("temperatureControl") || this._unit("setpoint") || "°F")}</strong></span>
          </div>
        </div>
        <div class="temperature-adjust">
          <button type="button" class="adjust-button" data-step="-1" aria-label="Lower target temperature"${!setpointEntity || !targetAvailable ? " disabled" : ""}>−</button>
          <span>${this._escape(min)}–${this._escape(max)}${this._escape(this._unit("temperatureControl") || this._unit("setpoint") || "°F")}</span>
          <button type="button" class="adjust-button increase" data-step="1" aria-label="Raise target temperature"${!setpointEntity || !targetAvailable ? " disabled" : ""}>+</button>
        </div>
        <div class="filter-chip"><ha-icon icon="mdi:air-filter"></ha-icon>Filter: ${this._escape(this._value("filterStatus", "Unavailable"))}</div>
      </section>
      <section class="section controls-pump-section">
        <div class="section-title"><ha-icon icon="mdi:water"></ha-icon><h3>Pumps</h3></div>
        <div class="pump-panel">
          ${this._spaIllustration()}
          <div class="pump-buttons" role="group" aria-label="Pump controls" style="--pump-count: ${pumpCount}">
            ${pumpControls}
          </div>
        </div>
        <div class="controls">
          ${this._lightControl()}
        </div>
      </section>`;
    const waterCareView = `
      <section class="section chemistry-section">
        <div class="brand-mark">SPA BOY <ha-icon icon="mdi:flask-outline"></ha-icon></div>
        <div class="chemistry-grid">
          ${this._chemistryCard("orp", "ORP", "mdi:flash", "orpStatus")}
          ${this._chemistryCard("ph", "pH", "mdi:test-tube", "phStatus")}
        </div>
        <div class="care-card">
          <div class="care-title"><ha-icon icon="mdi:water-sync"></ha-icon><span>SpaBoy sanitizer</span></div>
          <strong class="care-value">${this._escape(sanitizerStatus)}</strong>
        </div>
        <div class="controls">
          ${this._control("boost", "Boost mode", "mdi:rocket-launch")}
        </div>
      </div>
      <section class="section">
        <div class="section-title"><ha-icon icon="mdi:air-filter"></ha-icon><h3>Filtration</h3></div>
        <div class="filtration-grid">
          ${this._metric("filterStatus", "Filter status", "mdi:air-filter")}
          ${this._metric("filtrationDuration", "Cycle duration", "mdi:timer-outline")}
          ${this._metric("filtrationFrequency", "Cycles per day", "mdi:refresh")}
        </div>
        <div class="status-pills">
          <button class="pill" type="button" data-history="spaboyConnected"
            aria-label="Show history for SpaBoy connection" title="SpaBoy connection: ${this._escape(spaboyConnectedStatus)}"${!spaboyConnectedEntityId ? " disabled" : ""}>SpaBoy connection: ${this._escape(spaboyConnectedStatus)}</button>
          <button class="pill" type="button" data-history="filterSuspension"
            aria-label="Show history for Filter suspension" title="Filter suspension: ${this._escape(filterSuspensionStatus)}"${!filterSuspensionEntityId ? " disabled" : ""}>Filter suspension: ${this._escape(filterSuspensionStatus)}</button>
          <button class="pill" type="button" data-history="power"
            aria-label="Show history for Power" title="Power: ${this._escape(powerDisplay)}"${!powerEntityId ? " disabled" : ""}>Power: ${this._escape(powerDisplay)}</button>
          <button class="pill" type="button" data-history="problem"
            aria-label="Show history for Problem" title="Problem: ${this._escape(problemStatus)}"${!problemEntityId ? " disabled" : ""}>Problem: ${this._escape(problemStatus)}</button>
        </div>
      </section>`;

    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; color: var(--primary-text-color); }
        ha-card { overflow: hidden; border-radius: var(--ha-card-border-radius, 18px); }
        .header { padding: 18px 18px 12px; }
        .topline { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
        h2 { margin: 0; font-size: 1.12rem; font-weight: 600; }
        .connection { display: inline-flex; align-items: center; gap: 7px; color: var(--secondary-text-color); font-size: .7rem; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; }
        .connection::before { width: 8px; height: 8px; border-radius: 50%; background: var(--secondary-text-color); content: ""; }
        .connection.online::before { background: var(--success-color, #28a36a); }
        .connection.offline::before { background: var(--error-color, #d33b4c); }
        .connection.online { color: var(--success-color, #25865b); }
        .connection.offline { color: var(--error-color, #c62828); }
        .tabs { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; margin-top: 16px; padding: 4px; border-radius: 11px; background: var(--secondary-background-color); }
        .tab { min-height: 36px; border: 0; border-radius: 8px; color: var(--secondary-text-color); background: transparent; font: inherit; font-size: .72rem; font-weight: 700; letter-spacing: .05em; text-transform: uppercase; cursor: pointer; }
        .tab.active { color: var(--text-primary-color, white); background: var(--primary-color); }
        .temperature-panel { margin: 0 12px; padding: 18px 16px 14px; border: 1px solid var(--divider-color); border-radius: 16px; background: var(--card-background-color, var(--ha-card-background, white)); text-align: center; }
        .controls-temperature-panel { padding-top: 14px; padding-bottom: 10px; }
        .controls-temperature-panel .dial { width: min(200px, 68vw); }
        .section-title { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
        .section-title ha-icon { color: var(--secondary-text-color); --mdc-icon-size: 18px; }
        .section-title h3 { margin: 0; font-size: .9rem; font-weight: 600; }
        .dial { position: relative; display: grid; place-items: center; width: min(220px, 72vw); aspect-ratio: 1; margin: 0 auto; }
        .dial-ring { position: absolute; inset: 3px; border-radius: 50%; background: conic-gradient(from 225deg, transparent 0% var(--progress), var(--divider-color) var(--progress) 75%, transparent 75% 100%), conic-gradient(from 225deg, #498cf2 0%, #e44b56 75%, transparent 75% 100%); }
        .dial-center { position: absolute; inset: 12px; border-radius: 50%; background: var(--card-background-color, var(--ha-card-background, white)); }
        .dial-scale { position: absolute; inset: 0; z-index: 2; pointer-events: none; }
        .dial-label { position: absolute; transform: translate(-50%, -50%); color: var(--secondary-text-color); font-size: .62rem; font-weight: 500; line-height: 1; }
        .dial-reading { position: relative; z-index: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 5px; width: 100%; height: 100%; padding-top: 5px; }
        .current-temperature { font-size: clamp(2.6rem, 12vw, 3.8rem); line-height: 1; font-weight: 400; letter-spacing: -2px; }
        .current-temperature small { margin-left: 3px; font-size: .38em; font-weight: 600; letter-spacing: 0; vertical-align: top; }
        .target-temperature { font-size: .8rem; }
        .target-temperature strong { color: var(--primary-color); }
        .temperature-adjust { display: flex; align-items: center; justify-content: center; gap: 14px; margin-top: 4px; color: var(--secondary-text-color); font-size: .7rem; }
        .adjust-button { display: grid; place-items: center; width: 36px; height: 36px; border: 0; border-radius: 50%; color: var(--primary-text-color); background: var(--secondary-background-color); font: inherit; font-size: 1.2rem; cursor: pointer; }
        .adjust-button.increase { color: var(--text-primary-color, white); background: var(--primary-color); }
        .adjust-button:disabled { opacity: .45; cursor: not-allowed; }
        .filter-chip { display: inline-flex; align-items: center; gap: 5px; margin-top: 12px; padding: 5px 12px; border-radius: 16px; color: var(--secondary-text-color); background: var(--secondary-background-color); font-size: .72rem; text-transform: capitalize; }
        .filter-chip ha-icon { --mdc-icon-size: 15px; }
        .section { padding: 18px 16px 0; }
        .section .section-title { margin-bottom: 10px; }
        .controls-pump-section { padding-top: 12px; }
        .controls-pump-section .section-title { margin-bottom: 8px; }
        .controls { display: grid; grid-template-columns: 1fr; gap: 8px; margin-top: 12px; }
        .controls-pump-section .controls { margin-top: 8px; }
        .control { display: flex; align-items: center; gap: 9px; min-width: 0; min-height: 48px; padding: 10px; border: 1px solid var(--divider-color); border-radius: 12px; color: var(--primary-text-color); background: var(--card-background-color, var(--ha-card-background, white)); text-align: left; cursor: pointer; font: inherit; }
        .control ha-icon { flex: 0 0 auto; color: var(--secondary-text-color); --mdc-icon-size: 20px; }
        .control span:nth-of-type(1) { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: .8rem; }
        .control-state { margin-left: auto; color: var(--secondary-text-color); font-size: .68rem; }
        .control.active { border-color: color-mix(in srgb, var(--primary-color) 45%, var(--divider-color)); background: color-mix(in srgb, var(--primary-color) 7%, var(--card-background-color, white)); }
        .control.active ha-icon, .control.active .control-state { color: var(--primary-color); }
        .control:disabled { opacity: .55; cursor: not-allowed; }
        .light-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 56px; padding: 8px 12px; border: 1px solid var(--divider-color); border-radius: 28px; color: var(--primary-text-color); background: var(--card-background-color, var(--ha-card-background, white)); }
        .controls-pump-section .light-row { min-height: 36px; padding: 4px 10px; }
        .light-label { display: flex; align-items: center; gap: 9px; font-size: .9rem; font-weight: 600; }
        .light-label ha-icon { color: var(--secondary-text-color); --mdc-icon-size: 21px; }
        .light-toggle { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-width: 92px; min-height: 38px; padding: 4px 10px 4px 4px; border: 0; border-radius: 22px; color: var(--primary-text-color); background: var(--secondary-background-color); cursor: pointer; font: inherit; }
        .controls-pump-section .light-toggle { gap: 6px; min-height: 28px; padding: 2px 8px 2px 2px; }
        .light-toggle.active { flex-direction: row-reverse; color: var(--text-primary-color, white); background: var(--primary-color); }
        .light-toggle-thumb { flex: 0 0 30px; width: 30px; height: 30px; border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgb(0 0 0 / 35%); }
        .controls-pump-section .light-toggle-thumb { flex-basis: 24px; width: 24px; height: 24px; }
        .light-toggle-state { font-size: .72rem; font-weight: 700; letter-spacing: .03em; text-transform: uppercase; white-space: nowrap; }
        .light-toggle:disabled { opacity: .55; cursor: not-allowed; }
        .pump-panel { padding: 12px; border: 1px solid var(--divider-color); border-radius: 15px; background: var(--card-background-color, var(--ha-card-background, white)); }
        .controls-pump-section .pump-panel { padding: 10px; }
        .spa-illustration { display: grid; place-items: center; box-sizing: border-box; width: 100%; height: 142px; margin-bottom: 12px; padding: 0; border: 0; border-radius: 12px; color: inherit; background: radial-gradient(ellipse at center, color-mix(in srgb, var(--primary-color) 12%, var(--secondary-background-color)) 0%, var(--secondary-background-color) 72%); font: inherit; }
        .controls-pump-section .spa-illustration { height: 96px; margin-bottom: 8px; }
        .spa-illustration-button { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; cursor: pointer; }
        .spa-illustration-button:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
        .spa-illustration ha-icon { color: var(--primary-color); opacity: .78; --mdc-icon-size: 112px; }
        .controls-pump-section .spa-illustration ha-icon { --mdc-icon-size: 72px; }
        .spa-illustration-label { color: var(--primary-color); font-size: .75rem; font-weight: 700; letter-spacing: .08em; line-height: 1; }
        .pump-buttons { display: grid; grid-template-columns: repeat(var(--pump-count), minmax(0, 1fr)); gap: 8px; }
        .pump-button { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 5px; min-width: 0; min-height: 64px; padding: 7px 3px; border: 1px solid var(--divider-color); border-radius: 12px; color: var(--primary-text-color); background: var(--secondary-background-color); cursor: pointer; font: inherit; }
        .controls-pump-section .pump-button { min-height: 56px; padding: 6px 3px; }
        .pump-button-main { display: flex; align-items: center; justify-content: center; gap: 5px; font-size: 1rem; font-weight: 700; line-height: 1; }
        .pump-button-main ha-icon { color: var(--secondary-text-color); --mdc-icon-size: 22px; }
        .pump-state { max-width: 100%; overflow: hidden; color: var(--secondary-text-color); font-size: .58rem; line-height: 1; text-overflow: ellipsis; white-space: nowrap; }
        .pump-button.active { border-color: var(--primary-color); color: var(--text-primary-color, white); background: var(--primary-color); }
        .pump-button.active .pump-button-main ha-icon, .pump-button.active .pump-state { color: var(--text-primary-color, white); }
        .pump-button:disabled { opacity: .55; cursor: not-allowed; }
        .chemistry-section { padding-top: 16px; }
        .brand-mark { display: flex; align-items: center; gap: 6px; margin: 0 4px 12px; color: var(--primary-color); font-size: 1rem; font-style: italic; font-weight: 800; letter-spacing: .05em; }
        .brand-mark ha-icon { --mdc-icon-size: 17px; }
        .chemistry-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .chem-card { position: relative; display: block; box-sizing: border-box; width: 100%; min-height: 125px; padding: 14px 12px 14px 18px; overflow: hidden; border: 1px solid var(--divider-color); border-radius: 15px; color: var(--primary-text-color); background: var(--secondary-background-color); font: inherit; text-align: left; cursor: pointer; }
        .chem-card:hover:not(:disabled) { border-color: var(--primary-color); }
        .chem-card:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
        .chem-card:disabled { opacity: .6; cursor: not-allowed; }
        .chem-card::before { position: absolute; top: 14px; bottom: 14px; left: 10px; width: 4px; border-radius: 4px; background: var(--chem-color, var(--primary-color)); content: ""; }
        .chem-heading { display: flex; justify-content: space-between; color: var(--secondary-text-color); font-size: .78rem; }
        .chem-heading ha-icon { --mdc-icon-size: 15px; }
        .chem-value { display: block; margin-top: 14px; font-size: clamp(1.7rem, 8vw, 2.4rem); line-height: 1; font-weight: 500; }
        .chem-unit { margin-left: 3px; font-size: .7rem; color: var(--secondary-text-color); }
        .chem-status { display: block; margin-top: 8px; color: var(--secondary-text-color); font-size: .72rem; text-transform: capitalize; }
        .care-card { display: flex; flex-direction: column; gap: 7px; margin-top: 12px; padding: 15px; border: 1px solid var(--divider-color); border-radius: 14px; }
        .care-title { display: flex; align-items: center; gap: 7px; color: var(--secondary-text-color); font-size: .82rem; }
        .care-title ha-icon { --mdc-icon-size: 18px; }
        .care-value { font-size: 1.1rem; text-transform: capitalize; }
        .filtration-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px 8px; padding: 13px; border: 1px solid var(--divider-color); border-radius: 14px; }
        .metric { display: flex; align-items: center; gap: 8px; min-width: 0; }
        .metric ha-icon { flex: 0 0 auto; color: var(--secondary-text-color); --mdc-icon-size: 19px; }
        .metric-copy { display: flex; flex-direction: column; min-width: 0; gap: 3px; }
        .metric-label { overflow: hidden; color: var(--secondary-text-color); text-overflow: ellipsis; white-space: nowrap; font-size: .7rem; }
        .metric-value { font-size: .86rem; font-weight: 500; overflow-wrap: anywhere; }
        .metric-value small { color: var(--secondary-text-color); font-size: .76em; font-weight: 400; }
        .status-pills { display: grid; box-sizing: border-box; width: 100%; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; margin-top: 10px; }
        .pill { box-sizing: border-box; width: 100%; min-width: 0; overflow: hidden; padding: 6px 5px; border: 0; border-radius: 14px; color: var(--secondary-text-color); background: var(--secondary-background-color); font: inherit; font-size: .62rem; text-align: left; text-overflow: ellipsis; white-space: nowrap; cursor: pointer; }
        .pill:hover:not(:disabled) { filter: brightness(1.12); }
        .pill:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
        .pill:disabled { opacity: .55; cursor: not-allowed; }
        .alert { margin: 16px 16px 0; padding: 10px 12px; border-radius: 10px; color: var(--error-color, #c62828); background: color-mix(in srgb, var(--error-color, #c62828) 10%, transparent); font-size: .82rem; }
        .message { margin: 12px 16px 0; color: var(--error-color, #c62828); font-size: .82rem; }
        .footer { height: 16px; }
        @media (max-width: 340px) {
          .header { padding: 15px 13px 10px; }
          .section { padding-right: 12px; padding-left: 12px; }
          .control { gap: 6px; padding: 9px 7px; }
          .control-state { font-size: .62rem; }
          .pump-panel { padding: 9px; }
          .pump-buttons { gap: 5px; }
          .pump-button-main { gap: 3px; }
          .pump-button-main ha-icon { --mdc-icon-size: 18px; }
          .chem-card { padding-right: 7px; }
        }
      </style>
      <ha-card>
        <div class="header">
          <div class="topline">
            <h2>${title}</h2>
            <span class="connection ${connection.className}">${connection.label}</span>
          </div>
          <div class="tabs" role="tablist" aria-label="Spa dashboard sections">
            <button type="button" class="tab${!isWaterCare ? " active" : ""}" data-tab="controls" role="tab" aria-selected="${!isWaterCare}">Spa controls</button>
            <button type="button" class="tab${isWaterCare ? " active" : ""}" data-tab="water-care" role="tab" aria-selected="${isWaterCare}">Water care</button>
          </div>
        </div>
        ${isWaterCare ? waterCareView : controlView}
        ${hasErrors ? `<div class="alert" role="status">Spa reported: ${this._escape(errors)}</div>` : ""}
        ${this._error ? `<div class="message" role="alert">${this._escape(this._error)}</div>` : ""}
        <div class="footer"></div>
      </ha-card>`;

    this.shadowRoot.querySelectorAll("[data-tab]").forEach((button) => {
      button.addEventListener("click", () => {
        this._activeTab = button.dataset.tab;
        this._render();
      });
    });
    this.shadowRoot.querySelectorAll("[data-history]").forEach((button) => {
      button.addEventListener("click", () => {
        const key = button.dataset.history;
        const entityId = this._entities()[key];
        if (!entityId) return;

        this.dispatchEvent(
          new CustomEvent("hass-more-info", {
            detail: { entityId },
            bubbles: true,
            composed: true,
          }),
        );
      });
    });
    this.shadowRoot.querySelectorAll("[data-control]").forEach((button) => {
      button.addEventListener("click", this._handleClick);
    });
    this.shadowRoot.querySelectorAll("[data-button-press]").forEach((button) => {
      button.addEventListener("click", this._handleButtonPress.bind(this));
    });
    this.shadowRoot.querySelectorAll("[data-step]").forEach((button) => {
      button.addEventListener("click", this._handleTemperatureStep.bind(this));
    });
  }

  _chemistryCard(key, label, icon, statusKey) {
    const state = this._value(statusKey, "Unavailable");
    const value = this._value(key);
    const statusClass = state.toLowerCase().includes("ok") ? "good" : "caution";
    const segments = CHEMISTRY_COLOR_SEGMENTS[key];
    const reading = Number(this._entity(key)?.state);
    const segmentColor =
      segments && Number.isFinite(reading)
        ? segments.reduce(
            (selectedColor, segment) => (reading >= segment.from ? segment.color : selectedColor),
            segments[0].color,
          )
        : undefined;
    const color =
      segmentColor ??
      (statusClass === "good"
        ? "var(--success-color, #429447)"
        : "var(--warning-color, #e1aa20)");
    const unavailable = !this._entity(key);
    return `
      <button class="chem-card ${statusClass}" type="button" data-history="${key}"
        aria-label="Show history for ${label}"${unavailable ? " disabled" : ""}
        style="--chem-color: ${color}">
        <span class="chem-heading"><span>${label}</span><ha-icon icon="${icon}"></ha-icon></span>
        <strong class="chem-value">${this._escape(value)}<small class="chem-unit">${this._escape(this._unit(key))}</small></strong>
        <span class="chem-status">${this._escape(state)}</span>
      </button>`;
  }

  async _handleClick(event) {
    const key = event.currentTarget.dataset.control;
    const entityId = this._entities()[key];
    const isOn = this._entity(key)?.state === "on";
    if (!entityId || !this._hass) return;

    try {
      await this._hass.callService("switch", isOn ? "turn_off" : "turn_on", {
        entity_id: entityId,
      });
      this._error = "";
    } catch (error) {
      this._error = `Could not control ${key}. Check Home Assistant logs and entity availability.`;
      console.error("Arctic Spa card failed to call switch service.", error);
    }
    this._render();
  }

  async _handleButtonPress(event) {
    const key = event.currentTarget.dataset.buttonPress;
    const entityId = this._entities()[key];
    const entity = this._entity(key);
    if (!entityId || !entity || entity.state === "unavailable" || !this._hass) return;

    try {
      await this._hass.callService("button", "press", {
        entity_id: entityId,
      });
      this._error = "";
    } catch (error) {
      this._error = "Could not activate Spa Easy Mode. Check Home Assistant logs and entity availability.";
      console.error("Arctic Spa card failed to press Spa Easy Mode.", error);
    }
    this._render();
  }

  async _handleTemperatureStep(event) {
    const entityId = this._entities().temperatureControl;
    const target = Number(this._entity("temperatureControl")?.state);
    const attributes = this._entity("temperatureControl")?.attributes ?? {};
    const min = Number(attributes.min ?? attributes.native_min_value ?? 59);
    const max = Number(attributes.max ?? attributes.native_max_value ?? 104);
    const step = Number(attributes.step ?? attributes.native_step ?? 1);
    if (!entityId || !this._hass || !Number.isFinite(target)) return;

    const value = Math.max(min, Math.min(max, target + Number(event.currentTarget.dataset.step) * step));

    try {
      await this._hass.callService("number", "set_value", {
        entity_id: entityId,
        value,
      });
      this._error = "";
    } catch (error) {
      this._error = "Could not change the target temperature. Check Home Assistant logs and entity availability.";
      console.error("Arctic Spa card failed to set temperature.", error);
    }
    this._render();
  }
}

class ArcticSpaCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = {};
    this._hass = undefined;
    this._handleValueChanged = this._handleValueChanged.bind(this);
  }

  setConfig(config) {
    this._config = config;
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  get hass() {
    return this._hass;
  }

  _render() {
    if (!this.shadowRoot || !this._config) return;

    let form = this.shadowRoot.querySelector("ha-form");
    if (!form) {
      this.shadowRoot.innerHTML = "<ha-form></ha-form>";
      form = this.shadowRoot.querySelector("ha-form");
      form.addEventListener("value-changed", this._handleValueChanged);
    }

    form.hass = this._hass;
    const data = { ...this._config };
    const entities = data.entities;
    delete data.entities;
    if (entities && typeof entities === "object" && !Array.isArray(entities)) {
      for (const [name] of ENTITY_FIELDS) {
        if (Object.prototype.hasOwnProperty.call(entities, name)) {
          data[name] = entities[name];
        }
      }
    }
    if (
      !Object.prototype.hasOwnProperty.call(entities ?? {}, "easyMode") &&
      this._hass?.states?.["button.spa_easy_mode"]
    ) {
      data.easyMode = "button.spa_easy_mode";
    }
    form.data = data;
    const configForm = ArcticSpaCard.getConfigForm();
    form.schema = configForm.schema;
    form.computeLabel = configForm.computeLabel;
    form.computeHelper = configForm.computeHelper;
  }

  _handleValueChanged(event) {
    const values = event.detail.value;
    const currentEntities = this._config.entities;
    const entities =
      currentEntities && typeof currentEntities === "object" && !Array.isArray(currentEntities)
        ? { ...currentEntities }
        : {};
    const nestedEntities = values.entities;
    if (nestedEntities && typeof nestedEntities === "object" && !Array.isArray(nestedEntities)) {
      Object.assign(entities, nestedEntities);
    }

    const updates = { ...values };
    delete updates.entities;
    for (const [name] of ENTITY_FIELDS) {
      if (!Object.prototype.hasOwnProperty.call(values, name)) continue;
      const entityId = values[name];
      if (entityId === undefined || entityId === "") {
        delete entities[name];
      } else {
        entities[name] = entityId;
      }
      delete updates[name];
    }

    const config = { ...this._config, ...updates };
    if (Object.keys(entities).length > 0) {
      config.entities = entities;
    } else {
      delete config.entities;
    }
    this._config = config;
    this.dispatchEvent(
      new CustomEvent("config-changed", {
        detail: { config },
        bubbles: true,
        composed: true,
      }),
    );
  }
}

if (!customElements.get("arctic-spa-card-editor")) {
  customElements.define("arctic-spa-card-editor", ArcticSpaCardEditor);
}

if (!customElements.get("arctic-spa-card")) {
  customElements.define("arctic-spa-card", ArcticSpaCard);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((card) => card.type === "arctic-spa-card")) {
  window.customCards.push({
    type: "arctic-spa-card",
    name: "Arctic Spa Card",
    description: "Monitor and control an Arctic Spa hot tub.",
  });
}
