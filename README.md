# Arctic Spa Card

A custom Home Assistant Lovelace card for the [Arctic Spas — Home Assistant Integration
](https://github.com/jkol/ha-arctic-spas), perhaps [Arctic Spa integration](https://github.com/jensenbox/ha-arctic-spa) as well, with separate Spa Controls and Water Care views. The controls view has a temperature dial with setpoint adjustment, pump and light controls, and filter status. Water Care shows SpaBoy pH/ORP readings and status, sanitizer production, and filtration details. Connectivity and active spa errors remain visible.

[![Add this repository to Home Assistant](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=derekpurdy&repository=ha-arctic-spa-card&category=plugin)

## Screenshots

### Spa controls

![Arctic Spa card showing the Spa Controls view](./screenshots/spa-controls.png)

### Water care

![Arctic Spa card showing the Water Care view](./screenshots/water-care.png)

## Features

### Spa Controls

- Displays current water temperature and the target setpoint in a temperature dial with a blue-to-red gradient and five evenly spaced range labels.
- Raises or lowers the target using the integration's Temperature Setpoint number entity. The card reads the number entity's unit, minimum, maximum, and step when available.
- Shows 1–5 numbered pump buttons in a spa-themed panel, configurable with `pumpCount` (default: 3), plus a full-width Lights row with a switch-style button. Pump buttons display the reported `Off`, `Low`, or `High` state from their state sensors; turning a pump switch on commands high speed, and turning it off commands off.
- Uses the spa illustration to activate Spa Easy Mode when `button.spa_easy_mode` is available. The button can be selected or overridden in the visual editor; without an available entity, the illustration remains decorative.
- The referenced integration provides entities for up to three pumps. Pumps 4 and 5 require custom switch entity overrides; optional state sensor overrides can provide their displayed states.
- Shows the current filter status.

### Water Care

- Displays pH and ORP readings with their units and the corresponding status sensors. Click either reading or any of the four status bubbles to open the corresponding Home Assistant history; statuses containing `OK` are highlighted as good, and other statuses are highlighted for attention.
- Colors the pH accent red below 6.8 or at/above 8.2, orange from 6.8 to below 7.2 and from 7.8 to below 8.2, and green from 7.2 to below 7.8.
- Colors the ORP accent red below 400 or at/above 900 mV, orange from 400 to below 500 mV and from 750 to below 900 mV, and green from 500 to below 750 mV.
- Displays SpaBoy sanitizer production and the Boost Mode control, plus SpaBoy connectivity, filter suspension, filter status, filtration duration, filtration frequency, power in watts, and problem status.
- Shows an online, offline, or unknown connection indicator and any active spa errors on either tab.

Missing or unknown entity data uses field-specific fallback text, and missing or unavailable switches are disabled. Service-call failures appear on the card and are logged in the browser console.

## Installation

### HACS

1. In HACS, open **Frontend** and add this repository as a custom repository with category **Dashboard**.
2. Install **Arctic Spa Card** and reload the browser.
3. If prompted, add the resource from **Settings → Dashboards → Resources**:
   - URL: `/hacsfiles/ha-arctic-spa-card/arctic-spa-card.js`
   - Resource type: **JavaScript Module**

### Manual

1. Copy `arctic-spa-card.js` to your Home Assistant `config/www` directory.
2. Add a dashboard resource under **Settings → Dashboards → Resources**:
   - URL: `/local/arctic-spa-card.js`
   - Resource type: **JavaScript Module**
3. Reload the browser.

## Configuration

The visual editor shows the title, pump count, and every entity selector directly
in the main form; none are hidden in a collapsed section. Leave an entity selector
blank to use the default entity ID. YAML configuration keeps custom entity IDs in
the `entities` mapping.

Card-specific options are `title`, `pumpCount`, and `entities`:

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | string | `Arctic Spa` | Title displayed in the card header. |
| `pumpCount` | integer (1–5) | `3` | Number of pump controls to show. |
| `entities` | mapping | See entity reference below | Optional custom entity IDs. Unspecified keys use defaults when available. |

Minimal YAML:

```yaml
type: custom:arctic-spa-card
title: Backyard Spa
pumpCount: 2
```

Example with custom entity IDs:

```yaml
type: custom:arctic-spa-card
title: Backyard Spa
entities:
  temperature: sensor.arctic_spa_temperature
  setpoint: sensor.arctic_spa_setpoint
  temperatureControl: number.arctic_spa_temperature_setpoint
  easyMode: button.spa_easy_mode
  power: sensor.spa_power
  problem: binary_sensor.spa_problem
  connected: binary_sensor.arctic_spa_connected
  lights: switch.arctic_spa_lights
  pump1: switch.arctic_spa_pump_1_jets
  pump2: switch.arctic_spa_pump_2_jets
  boost: switch.arctic_spa_boost_mode
```

To show five pumps, set `pumpCount: 5` and map the extra pump entities if
available:

```yaml
type: custom:arctic-spa-card
pumpCount: 5
entities:
  pump4: switch.your_pump_4
  pump4State: sensor.your_pump_4_state
  pump5: switch.your_pump_5
  pump5State: sensor.your_pump_5_state
```

## Entity reference

The defaults below match entity IDs created by the integration for its default **Arctic Spa** device name. If your entity IDs differ, select replacements in the visual editor or set them in the YAML `entities` mapping. Entity IDs are case-sensitive.

| Key | Default entity ID | Used for |
| --- | --- | --- |
| `temperature` | `sensor.arctic_spa_temperature` | Current water temperature. |
| `setpoint` | `sensor.arctic_spa_setpoint` | Setpoint reading used if the number entity is not present. |
| `temperatureControl` | `number.arctic_spa_temperature_setpoint` | Target temperature and plus/minus control. |
| `ph` | `sensor.arctic_spa_ph` | SpaBoy pH reading. |
| `phStatus` | `sensor.arctic_spa_ph_status` | pH status and good/attention highlighting. |
| `orp` | `sensor.arctic_spa_orp` | SpaBoy ORP reading. |
| `orpStatus` | `sensor.arctic_spa_orp_status` | ORP status and good/attention highlighting. |
| `filterStatus` | `sensor.arctic_spa_filter_status` | Filter state in both views. |
| `filtrationDuration` | `sensor.arctic_spa_filtration_duration` | Filtration duration reading. |
| `filtrationFrequency` | `sensor.arctic_spa_filtration_frequency` | Filtration cycles per day reading. |
| `power` | `sensor.spa_power` | Spa power reading; displays the entity's unit or W if no unit is reported. |
| `problem` | `binary_sensor.spa_problem` | Problem status; `off` displays OK and `on` displays Detected. |
| `pump1State` | `sensor.arctic_spa_pump_1_state` | Pump 1 off/low/high state. |
| `pump2State` | `sensor.arctic_spa_pump_2_state` | Pump 2 off/low/high state. |
| `pump3State` | `sensor.arctic_spa_pump_3_state` | Pump 3 off/low/high state. |
| `pump4State` | None | Optional Pump 4 off/low/high state sensor; provide a custom entity ID. |
| `pump5State` | None | Optional Pump 5 off/low/high state sensor; provide a custom entity ID. |
| `errors` | `sensor.arctic_spa_errors` | Active spa errors. |
| `connected` | `binary_sensor.arctic_spa_connected` | Spa online/offline indicator. |
| `spaboyConnected` | `binary_sensor.arctic_spa_spaboy_connected` | SpaBoy connection state. |
| `spaboyProducing` | `binary_sensor.arctic_spa_spaboy_producing` | Sanitizer production state. |
| `filterSuspension` | `binary_sensor.arctic_spa_filter_suspension` | Filter suspension state. |
| `lights` | `switch.arctic_spa_lights` | Light toggle. |
| `pump1` | `switch.arctic_spa_pump_1_jets` | Pump 1 toggle. |
| `pump2` | `switch.arctic_spa_pump_2_jets` | Pump 2 toggle. |
| `pump3` | `switch.arctic_spa_pump_3_jets` | Pump 3 toggle. |
| `pump4` | None | Optional Pump 4 switch; provide a custom entity ID to control it. |
| `pump5` | None | Optional Pump 5 switch; provide a custom entity ID to control it. |
| `boost` | `switch.arctic_spa_boost_mode` | Boost Mode toggle. |
| `easyMode` | `button.spa_easy_mode` when available | Presses Spa Easy Mode. Automatically used when present; otherwise leave unconfigured or select an entity in the visual editor. |

Set `pumpCount` to an integer from 1 to 5 to choose how many pump controls to
show. The default is 3. The referenced integration currently provides entities
only for Pumps 1–3; Pumps 4 and 5 are disabled until you map their switch entity
IDs in `entities`. You can also map their state sensors if available. The card
supports `entities.pumpN: null` to hide an individual pump control. It displays
filtration duration and frequency but does not edit them. It also does not show
chlorine level, cell life, or spa usage because the integration does not expose
those values as entities.

The card refreshes when Home Assistant updates its entity states. The referenced integration currently polls the spa every 60 seconds. Boost Mode state is tracked locally by the integration and may show as off after Home Assistant restarts, even if the spa's actual boost state differs.
