# Brown Trombone

A rear end that answers in farts. Live at <https://myceliation.github.io/fart/>.

You type or speak to it. It writes an answer in English, then says that answer through a
physical model of a fart. An English translation can be shown underneath (it starts off).
You can also hold PUSH and play it by hand. On a phone the body stays pinned at the top
while the controls scroll underneath.

## What is in it

| File | What it does |
|---|---|
| `index.html` | The page and its styles. |
| `dsp.js` | The sound. Gas under pressure, a sphincter modelled as a sprung valve, a colon that resonates behind it, cheeks that flap in front. Runs as an AudioWorklet; falls back to the main thread where worklets are missing. |
| `brain.js` | The small brain (reply lines plus a Markov chain), the loader for the optional larger brain, the rules that turn words into valve events, and the rules by which an answer reshapes the body. |
| `corpus.js` | The small brain's 438 reply lines. |
| `butt.js` | The 3D viewer. The body is a signed distance field drawn by sphere tracing in WebGL; the cheeks are on springs. |
| `cloud.js` | The cloud: brown, green, rainbow with glitter, any colour, or a picture used as a matte. |
| `app.js` | Controls, the anatomical drawing, the microbiome model, and the wiring between the parts. |

No build step and no dependencies. To run it locally, serve the folder and open it:

```
python -m http.server 8771
```

## Network use

With the small brain the page makes no requests to anyone else. Two things are opt-in:

- **Load the larger brain** fetches the transformers.js library from jsdelivr.net and the
  SmolLM2-135M-Instruct model (about 130 MB) from huggingface.co. It then runs in the tab.
- **mic** uses the browser's own speech recognition, which in some browsers sends audio to
  the browser maker.

Pictures chosen for the cloud or the backdrop stay on the visitor's computer.

## The models, briefly

- **Valve.** A mass on a spring, pushed open by the pressure across it, with a lossy collision
  when it shuts. The air beyond it has inertia, which is what keeps it buzzing (the same
  mechanism as a brass player's lips). Tension sets the pitch, from about 25 to 390 pulses a second.
- **Colon.** A waveguide of up to 180 sections, about 1.3 m at 48 kHz, with eight adjustable
  diameters and haustra. Only the part that holds gas takes part.
- **Rectum.** Its own chamber at the bottom of the waveguide, with no haustra: width, length,
  wall stretch and three transverse folds (the valves of Houston). The chamber also rings as a
  bottle whose neck is the canal, so a bigger rectum booms lower; a baggy wall fills slowly
  and wobbles; deep folds catch the gas and rattle.
- **Microbiome.** Fermenters make hydrogen and carbon dioxide from fibre. Methanogens,
  sulphate reducers and acetogens compete for the hydrogen. The resulting mixture sets the
  volume of gas, the smell, and the speed of sound in the colon. The numbers are illustrative.
- **Speech.** One valve event per syllable: the vowel sets pitch, the consonant sets the
  attack, punctuation sets the melody.

## Credits and licence

The idea of an anatomy played by hand comes from Neil Thapen's
[Pink Trombone](https://dood.al/pinktrombone/). No code from it is used.
The reply lines were first drafted by DeepSeek, then filtered and spot-checked.

Viral Public License. See `LICENSE`.
