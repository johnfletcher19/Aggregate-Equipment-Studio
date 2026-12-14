# Aggregate Equipment Studio

A universal equipment configuration studio for aggregate producers, dealers, and project teams. Build a radial stacker, transfer conveyor, or crusher plant, inspect a model that responds to the chosen equipment and options, and save a reviewable configuration for a sales discussion. The interface uses general equipment platform types; manufacturer and model references are retained solely as specification and pricing provenance.

## Run locally

This is a static site with no build step. Serve this directory over HTTP; opening the HTML directly from the file system does not support the JavaScript module imports.

```sh
python3 -m http.server 4173
```

Open [http://localhost:4173](http://localhost:4173). If that port is occupied, choose another port, such as `python3 -m http.server 4174`. The application and its Three.js dependencies are served locally; no API key is required.

Node.js 20 or later is an alternative local server and provides the validation and distribution commands:

```sh
npm start        # http://127.0.0.1:4173
npm test         # configuration and pricing integrity checks
npm run build    # static distribution in dist/
```

If port 4173 is occupied, use `PORT=4174 npm start`. No package installation is needed; the project uses Node.js built-ins and bundled browser dependencies.

## Equipment coverage

| Family | Equipment platforms |
| --- | --- |
| Radial stacker | Radial Stacker; Electric Radial Stacker price reference; Diesel Hydraulic Stacker price reference |
| Transfer conveyor | Stackable Transfer Conveyor; Road-Portable Conveyor |
| Crusher | Primary Jaw Plant; Closed-Circuit Cone Plant; Secondary Impact Crusher |

Conveyor and stacker size choices follow the catalog's sourced ranges. Crusher reference dimensions stay fixed for each machine. Accessory packages and finish choices update the schematic model and remain subject to supplier compatibility confirmation.

## Demonstrate a build

1. Choose a stacker, conveyor, or crusher.
2. Adjust the available dimensions and application options. The model and specification summary update together.
3. Rotate and zoom the model to inspect it, then use the view controls to reset the camera.
4. Save the configuration in the browser, export a build for review, or copy a configuration link. Export the generated 3D geometry as an OBJ model when needed.
5. Open **Review build** to name the build, add a company or project, review the line items and source links, print to PDF, or download a request for quotation draft for a supplier to review.

The 3D export downloads an `.obj` geometry file and an `.mtl` material file. Keep both in the same folder when importing the model into a 3D application; the browser may ask permission for multiple downloads. The export uses meters and contains the selected schematic accessories.

Saved builds use the current browser's local storage. Clearing browser data removes those copies. Exports and share links are the portable copies; keep an export when a build matters.

Use the theme control to switch between dark and light appearances. The preference is saved in the current browser and restored on your next visit.

## Pricing policy

Equipment and option prices must have an attributable public source before they can be shown as priced. Public manufacturer and dealer listings are dated advertised-price references for a particular machine, configuration, and condition. They do not price a generic platform or establish a current factory quotation for customized equipment. The app separates sourced prices from options that require a quote and does not invent incremental option prices.

A displayed priced subtotal covers only the components with a sourced price. Equipment, options, tax, freight, commissioning, and installation that do not have a verified price remain excluded and require a written quotation. A public reference price does not establish a final price for a customized configuration. Source links and dates appear with the pricing evidence.

The catalog and pricing evidence live in `js/catalog.js`. Manufacturer names, model names, and source URLs remain in that evidence to identify the exact basis for a specification or advertised price; they are not the studio's branding. Stable catalog IDs preserve existing saved builds. To update a price, record the amount, currency, source URL, source description, observation date, and the exact machine or option the evidence covers. Do not substitute a similar model's price or present an internal estimate as a verified public price. Recheck every source before a customer demonstration.

## Model and specification scope

The model is a conceptual visualization generated from the selected configuration. It is useful for discussing equipment layout and visible options. It is not a manufacturer CAD model, engineering drawing, transport envelope, load calculation, safety assessment, or fabrication model. Manufacturer engineering must confirm compatibility, dimensions, capacity, power, guarding, and site requirements.

The demonstration runs entirely in the browser. A prepared request for quotation is an export or draft for human review; the app does not transmit an order or send a request to a supplier. There is no backend, dealer inventory connection, or authenticated pricing service.

## Project layout

- `index.html` — application entry point.
- `styles.css` — responsive interface and print styling.
- `js/app.js` — configuration flow, persistence, sharing, and exports.
- `js/catalog.js` — equipment definitions, configuration validation, and pricing evidence.
- `js/viewer.js` — generated Three.js equipment models and viewer controls.
- `vendor/` — bundled Three.js runtime and orbit controls.
- `tests/catalog.test.mjs` — configuration and pricing integrity checks.

## Deployment

The project can be hosted as a static site, including GitHub Pages. Serve the complete directory so that the JavaScript modules, images, and local vendor files retain their relative paths. Review the deployed page and pricing-source links before using it in a customer presentation.
