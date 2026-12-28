# Remi backend demo

[Watch the 90-second Full HD cut](output/Remi-90s.mp4) · [Egyptian Arabic presenter notes](docs/narration-ar-90s.md) · [Scene overview](docs/Remi-90s.jpg)

Download the MP4 with Git LFS. From the repository root, run the following commands with Node.js 24 and Git LFS installed.

~~~powershell
git lfs pull --include="backend demo/output/*.mp4"
Set-Location "backend demo"
npm ci
node cut90.mjs --hd --audit
~~~

To rebuild the 90-second edit from the included silent master, run **node cut90.mjs --hd**. Edit the chapter labels, captions and time mapping in **cut90.mjs**. The soundtrack is included in public/score.pcm. The preview is an earlier editorial draft. The master and reference materials below cover the two-minute version.

## Original two-minute film

A two-minute technical film for live presentation. The story follows the typed receipt path in the existing Expo web export. Matching suggests one litre of whole milk while showing 500 ml already in the active kitchen. The presenter can explain the user decision without executing a purchase.

## Play locally

- [Full HD film with a quiet instrumental bed](output/technical-demo-final.mp4)
- [Silent Full HD film for live narration](output/technical-demo-no-narration.mp4)
- [Half-size preview](output/preview.mp4)
- [15-second matching study](output/proof.mp4)
- [Six storyboard frames](output/storyboard/) and [contact sheet](output/storyboard.jpg)
- [Thumbnail](output/thumbnail.png)
- [Egyptian Arabic speaker script](docs/narration-ar.md) and [English alternative](docs/narration-en.md)

Use a local video player at normal speed. Start speaking at the first frame. The primary cue at 01:36 distinguishes the litre on the receipt from the existing half-litre. There is no generated voice. The instrumental comes from cinematic-demo/work/score.pcm, the project's original score documented in score.mjs. It runs for 118 seconds, fades out and leaves two seconds of quiet at the end. The file is included in public so the render needs no network access.

## Open and edit

The working environment used Windows with Node.js 24, npm, Chrome and the system Consolas typeface. DM Sans and the wordmark come from mobile-app/assets. All visual inputs are included under public. Run commands from the backend demo directory. For a fresh checkout run `npm ci` first.

```powershell
npm run studio
```

In Remotion Studio select **Remi** for the film or **Optics** for the proof. The compositions have 3,600 and 450 frames respectively. The Studio view is silent. The music pass is a separate export step.

- **src/index.tsx** registers the React compositions, waits for fonts and captured images, then draws the current Remotion frame.
- **src/film.ts** contains the shared deterministic scene. Edit dolly to adjust camera position, scale and roll. Edit cues for lower captions. Client, API, database, matching, stock, result and reveal functions share the same world. The timing of the shorter composition is mapped at the end of the file.
- **render.mjs** renders the same TypeScript scene through Node and Skia, streams RGBA frames to FFmpeg and creates the AAC mix. This is the master render path. It avoids repeated browser page captures. Studio and Skia can rasterize fonts and gradients slightly differently.
- **public/trace.json** contains the sanitized input, rows, diagnostic trigrams and service result. Score bars and names use its data. Other labels, amounts, framing and cue text are authored for this specific example. Update those alongside a different fixture.
- **audit.mjs** checks encoded metadata and writes inspection sheets to work. It runs a full error-fatal decode on each master.

## Rebuild

```powershell
node node_modules/typescript/bin/tsc --noEmit
npm run frames
npm run proof
node audit.mjs proof
npm run preview
node audit.mjs preview
npm run final
node release.mjs
node audit.mjs preview technical-demo-final technical-demo-no-narration
Copy-Item output/storyboard/01.png output/thumbnail.png
Copy-Item work/boards.jpg output/storyboard.jpg
```

The frames command produces a 36-frame inspection sheet. The proof command exports the six full-size stills and a short MP4. The first preview is a fast render for editorial review. The publish-preview command derives the smaller release copy from the finished master. The final command writes the silent file first and remuxes its video unchanged with the existing score. Re-running these commands replaces the corresponding generated files.

## Reproduce the local evidence

The included captures suffice for editing. A new capture requires the sibling backend dependencies and compiled dist, the existing mobile-app/dist web export, repository CSV data, migrations and local Chrome. Run `npm run capture` only with the same compatible build. No database URL or application credentials are required.

1. trace.mjs uses an in-memory PostgreSQL engine and reduced schema. It calls the compiled ReceiptService and TransactionRunner with a fixture adapter.
2. capture.mjs serves intercepted browser requests from the export, redirects the in-memory copy to a disposable identity and supplies the recorded response. External origins are blocked. The screen sequence is sampled at input events and retimed for presentation. The browser does not press Add.
3. verify-source.mjs checks the captured operation against the GraphQL schema, compares the SQL templates, exercises confidence boundaries and checks the source review state. The harnesses are adapted from cinematic-demo. The minified session bootstrap is specific to this web export. If a new build changes it, update the offline fixture before re-recording.

## Review materials

[Architecture analysis](docs/architecture-analysis.md) · [Evidence map](docs/technical-evidence-map.md) · [Storyboard and timings](docs/storyboard.md) · [Validation report](docs/validation-report.md)

The browser, parser and service were tested locally with synthetic data. Authentication, resolver routing and the possible follow-up write are illustrated from source. The selected path does not require OCR or an external AI model.
