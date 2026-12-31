# Anatomy of an engine

A scroll-through anatomy of a jet engine, then an interactive 3D workshop for five real turbofans: JT8D, F100, CFM56-7B, Trent XWB and PW1100G.
Spin them, cut them open, run air through, strip them to the bench and rebuild them in the right order.

No build step and no model files. Every part is generated in code from published dimensions, stage counts and shaft speeds.

- `engines.js`: the data for each engine, and what each part does
- `build.js`: turns that data into geometry (revolved casings, twisted blades, meshing gears) and works out the removal order
- `app.js`: camera, airflow, take-apart logic, cross-section chart, comparison
- `story.js`: the scroll story; it borrows the workshop’s canvas and gives it back
- `spot.js`: the field guide and quiz for naming the engine on an airliner
- `flight.js`: flight number lookup; it needs the relay in `/api/flight.js`, which runs on Vercel
- `index.html`: page and styles

To run it, serve the folder (`python3 -m http.server`) and open it, or put it on GitHub Pages as it is.
Sources and limits are listed at the foot of the page. Uses Three.js r160 from a CDN.
