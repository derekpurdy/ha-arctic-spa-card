# Arctic Spa Card

A custom Home Assistant Lovelace card for the [Arctic Spa integration](https://github.com/jensenbox/ha-arctic-spa), with separate Spa Controls and Water Care views. The controls view has a temperature dial with setpoint adjustment, pump and light controls, and filter status. Water Care shows SpaBoy pH/ORP readings and status, sanitizer production, and filtration details. Connectivity and active spa errors remain visible.

## Screenshots

### Spa controls

![Arctic Spa card showing the Spa Controls view](./screenshots/spa-controls.png)

### Water care

![Arctic Spa card showing the Water Care view](./screenshots/water-care.png)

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

Use the visual editor to set the card title and optionally choose entity overrides. By default, the card uses entity IDs generated from the integration's default **Arctic Spa** device name. Leave entity overrides blank to use those defaults. If your entity IDs differ, set the relevant keys in the visual editor or YAML.

To configure the card in YAML:

```yaml
type: custom:arctic-spa-card
title: Backyard Spa
```

Entity overrides are optional; any omitted keys keep their defaults.

```yaml
type: custom:arctic-spa-card
title: Backyard Spa
entities:
  temperature: sensor.arctic_spa_temperature
  setpoint: sensor.arctic_spa_setpoint
  temperatureControl: number.arctic_spa_temperature_setpoint
  connected: binary_sensor.arctic_spa_connected
  lights: switch.arctic_spa_lights
  pump1: switch.arctic_spa_pump_1_jets
  pump2: switch.arctic_spa_pump_2_jets
  boost: switch.arctic_spa_boost_mode
```

Supported `entities` keys are:

| Key | Integration entity |
| --- | --- |
| `temperature`, `setpoint`, `temperatureControl` | Temperature, Setpoint, Temperature Setpoint number |
| `ph`, `phStatus`, `orp`, `orpStatus` | SpaBoy pH/ORP readings and status |
| `filterStatus`, `filtrationDuration`, `filtrationFrequency` | Filter status and cycle settings |
| `pump1State`, `pump2State`, `pump3State` | Pump state sensors |
| `errors` | Active spa errors sensor |
| `connected`, `spaboyConnected`, `spaboyProducing`, `filterSuspension` | Connectivity and status binary sensors |
| `lights`, `pump1`, `pump2`, `pump3`, `boost` | Light, pump, and boost switches |

Pump 3 is shown when its switch key is present. The card controls pumps, lights, and boost through their integration switch entities, and sets temperature through the integration's number entity. Pump 3 entities are available in the integration source, although its feature summary may not mention them.

Temperature units and slider bounds are read from Home Assistant entity metadata when available. Sensor readings update on the integration's polling interval.
