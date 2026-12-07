# Arctic Spa card contributor guidance

## Project shape

- This repository is a dependency-free Home Assistant Lovelace custom card for the `jensenbox/ha-arctic-spa` integration. The card implementation is in `arctic-spa-card.js`; HACS metadata is in `hacs.json`.
- Keep the dashboard organized around the existing **Spa Controls** and **Water Care** views, and use Home Assistant theme variables and native accessible controls.
- Treat the integration's actual entities and services as the source of truth. Do not invent chlorine, cell-life, spa-usage, or filtration-control features the card cannot read or operate.

## Entity and configuration contract

- Keep `DEFAULT_ENTITIES`, the visible visual-editor selectors, YAML `entities` mapping, and the entity-reference table in `README.md` synchronized. The README is the user-facing reference for every supported key and its default entity ID.
- Preserve the current `title` and `entities` configuration shape. Keep `getConfigForm()` and `getConfigElement()` working together; Home Assistant frontends may rely on either editor API. The editor must pass Home Assistant's `hass` object to `ha-form` and emit a complete `config-changed` event when values change.
- Keep all entity selectors visible in the main editor form rather than behind an expandable section. Flatten editor form values into top-level selectors, then emit the existing nested `entities` mapping so saved YAML remains compatible.
- Use the matching entity domains in editor selectors (`sensor`, `number`, `binary_sensor`, and `switch`). Leave entity selections optional so the default Arctic Spa entity IDs continue to work.
- Use switch entities for pump, light, and boost actions, and the temperature number entity for setpoint changes. Read temperature units and limits from entity metadata. Filtration duration and frequency are display-only in this card.
- Display the pump state sensors' reported `off`, `low`, or `high` values; pump switch actions still command high or off.
- Keep the `pumpCount` setting an integer from 1 to 5 (default 3) and render that many pump controls. The current Arctic Spa integration provides entities for Pumps 1–3; Pumps 4–5 require optional entity overrides.
- Preserve graceful handling for missing or unknown sensor states, disable unavailable switch controls, and surface service-call failures instead of showing false success.

## Documentation and screenshots

- Update `README.md` whenever card features, entity mappings, editor options, limitations, or installation behavior change. Keep the feature list and complete entity table aligned with the implementation.
- Keep the Spa Controls and Water Care screenshots in `screenshots/` representative of the current UI.
- Include the official **Add to Home Assistant** HACS repository badge near the top of the README:

  ```markdown
  [![Add this repository to Home Assistant](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=<owner>&repository=<repository>&category=<category>)
  ```

  Derive the GitHub owner and repository from the Git remote, use `plugin` for this frontend card, and verify the link. If a project has no usable GitHub remote, do not invent one; ask for the repository details or explain why the badge cannot be added.

## Validation

- For UI or interaction changes, smoke-test both tabs, entity overrides, switch actions, temperature setpoint actions, and the visual editor APIs when a Home Assistant/browser environment is available.
- Run `git diff --check` before handing off changes.
