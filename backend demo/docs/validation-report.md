# Delivery validation | Remi

Both 120-second masters passed a complete FFmpeg decode with errors treated as fatal. FFprobe reported exactly 3,600 frames per master at 30 fps. All MP4s use H.264 and yuv420p.

| File | Duration | Frame size | Frames | Audio | Bytes |
|---|---:|---:|---:|---|---:|
| [technical-demo-final.mp4](technical-demo-final.json) | 120.000 s | 1920 × 1080 | 3,600 | AAC stereo, 48 kHz | 170,010,066 |
| [technical-demo-no-narration.mp4](technical-demo-no-narration.json) | 120.000 s | 1920 × 1080 | 3,600 | Silent | 167,120,024 |
| [preview.mp4](preview.json) | 120.000 s | 960 × 540 | 3,600 | Silent | 24,629,048 |
| [proof.mp4](proof.json) | 15.000 s | 1920 × 1080 | 450 | Silent | 18,768,325 |

The table links to machine-readable checks. Both masters have a front-loaded MP4 index. The elementary video streams have the same SHA-256 digest. The score is the project's supplied original instrumental, reduced to 56 percent amplitude. The 118-second source fades out and is padded with silence to exactly two minutes. There is no recorded speech. The Arabic and English scripts have 15 aligned cues each for the presenter. [Delivery checks](delivery-checks.json) also confirm the six 1920 × 1080 PNGs and thumbnail.

## Visual review

1. Reviewed draft frames across the entire timeline. Moved the extracted name away from the receipt, lifted gate labels out of the lower captions, widened the data-model view and separated the device and API during the closing reveal.
2. Rendered the six storyboard stills and a 450-frame proof before the full-length render. Inspected the storyboard sheet, a full-size ranking frame and 12 samples from the encoded proof. Retimed the proof to hold on the winner, enlarged the threshold text and added a gold confirmation sweep. Checked the revised proof and boards.
3. Rendered a full 960 × 540 preview. Reviewed 36 extracted frames and additional close samples at transitions. Added intermediate browser input frames, identified local demo and code walkthrough stages, moved a label clear of the phone and held the 500 ml balance longer. Inspected the revised shots before the Full HD pass.
4. Validated the editable TypeScript with tsc and rendered frame 2235 through the Remotion CLI using local Chrome at half scale. The delivery renderer uses the shared scene through Skia and FFmpeg. Inspected 36 decoded points across the final master. Camera travel deliberately takes departing objects outside the frame. The main facts in the small phone UI are repeated in large type.
5. Derived the release preview from the final silent master. Verified the metadata again. Video playback does not require the app, backend or internet.

## Source and runtime review

- The real local web export was driven in Playwright with intercepted traffic, synthetic session data and a replay of the service result. Its appearance differs from the newer screen source. The receipt image is a graphic derived from the sample lines.
- The parser and compiled matching service ran against an in-memory PostgreSQL fixture. The first query produced four ranked foods. Later reads provided food details and the household's 500 ml balance. No purchase mutation ran.
- The captured query passed schema validation. Source checks passed for the parsed fee and total, selected one-litre review, confidence boundaries, three compiled SQL templates and fixture counts. See [evidence map](technical-evidence-map.md).
- No production database, deployed API, live JWT validation, live membership repository or external inference service was used. The guard sequence is illustrated from code. The animation is explanatory and has no relationship to runtime performance.
- Checks cover software decoding, representative visual inspection and metadata. A physical projector, auditorium sound system and live speaker pacing were not tested. No synthetic voice was generated.
