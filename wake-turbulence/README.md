# Wake turbulence

An interactive 3D look at the wake an airliner leaves behind. Fly a second plane through it, or try to land behind a bigger jet.

- `wake.js`: the physics (strength, sinking, fading, ground effect, the air at any point and the roll it asks of a wing)
- `planes.js`: planes built from their real length and span
- `app.js`: the scene, controls and landing run

Plain scripts and three.js, with no build step. Open `index.html` through any web server.

The roll each following plane can hold off is an estimate. For learning, not for flight planning.
