# The launch welcome: how it was made

Remi opens with an animated welcome on every cold start, then hands over to Home. This document records the result, the whole process that led to it (including the dead ends), the tools and skills used and what each was for, and how to change it.

The app code is in commit `822575c` ("Animated launch welcome that lifts into Home's hero"). It sits on `596c2d8`, which committed the in-progress work it builds on.

## 1. What the user sees

| Time | What happens |
|---|---|
| Before the app loads | The native splash: plain lemon `#F8E45C` (cobalt `#1734BE` in dark mode). No artwork, so nothing can jump when the app takes over. |
| 0–0.6 s | Remi rises 24 pt and grows from 94% to full size, fading in. |
| 0.35–0.85 s | The "Remi" wordmark fades up 12 pt below him. |
| 0.5–1.6 s | He waves (−13°, +10°, −11°, +6°, then 0°, eased between keys). He blinks once at 1.3 s. The spoon's steam drifts throughout. |
| 0.7–1.68 s | Basil, carrot, tomato and lemon fly out from behind him along arcs, 140 ms apart. Each has three trailing particles that shrink and fade, gone before it lands. |
| After 1.8 s, once Home is ready | **Handoff, 720 ms.** The lemon panel lifts until its bottom edge meets Home's hero. Only the wordmark flies to its tag in Home's hero. Remi and the food ride up with the panel and fade. Home's content rises in below. |

- **Interaction:** Home is touchable from about 0.6 s into the handoff. A tap skips ahead once Home is ready.
- **Waiting:** if loading is slow, "Getting your kitchen ready…" appears at 2.5 s. At 8 s the welcome gives up and hands over anyway.
- **Without Home:** when Home isn't the first screen (login, onboarding), the welcome fades out instead.
- **Reduced motion:** shows the finished frame, then a 200 ms fade.
- **Light and dark, English and Arabic:** handled. The handoff measures Home's real layout, so Arabic (right-to-left) needs no special case.

The 1.8 s greeting is a deliberate, user-approved exception to DESIGN.md's "no minimum loading delay" rule (see the Launch screen entry there).

## 2. The process, in order

### 2.1 Starting point: the welcome references

**Source:** `~/Documents/Codex/2026-11-11/ca/outputs/remi-welcome`. This was an earlier preview package:
- `preview.html`, `motion.json` (the timing);
- the mascot cut into registered 600 × 585 layers: body, hat, wave, eyes, steam;
- the original wordmark;
- posters and a storyboard;
- a README with the palette and the references it drew on (Duolingo's character animation, Headspace, the Netflix ident).

Kept from it:
- the wave angles and the 0.48–2.06 s wave window;
- the curves: `cubic-bezier(0.23, 1, 0.32, 1)` for entrances, `(0.77, 0, 0.175, 1)` for on-screen moves;
- the rule that the logo is never regenerated or retyped.

### 2.2 First prototype: a web welcome screen with locally generated doodles

- **Built:** `~/Documents/Codex/2026-11-11/ca/outputs/remi-welcome-screen/index.html`, a 390 × 844 web screen. It had the mascot rig, the wordmark reveal, six kitchen doodles gathering around Remi, and the onboarding copy ("Plan your week in a minute", "Get started", "Sign in").
- **Doodle generation:** the doodles were made locally with Open-Generative-AI's own `local-ai:generate` handler (sd.cpp with Metal, the DreamShaper 8 model, already downloaded). There was no API key and no paid service. The script that called it is `generated/gen.cjs`.
- **Prompts:**

  | Prompt | Result |
  |---|---|
  | "doodle icon" | a filled blob inside a circle |
  | "coloring book" or "paper" | pencil sketches and halftone |
  | "flat vector clipart, minimalist line art…" | clean single subjects |

- **Line conversion** (`generated/key.cjs`, using sharp):
  - each clipart render became a cobalt line drawing;
  - dark neutral strokes stayed solid, and coloured fills became outlines (per-channel Sobel edges);
  - strokes were thickened to Remi's line weight.
- **Outcome:** the prototype was approved as a direction. The doodles were not used in the app: the app uses the hand-made vector food outlines from the OpenMotion package, which match the mascot better.

### 2.3 Fixing the mascot's lower-left corners

The original mascot had broken lower-left corners. The two bevel lines at the base stopped short of the outer edge.

- **Fix:** two strokes were added to `~/Content/Remi-App/Welcome-Animation/OpenMotion/assets/02-vector/mascot.svg`:
  - `#bevelJoinUpper`: `M213.6 526.9 L203.6 537.4`;
  - `#bevelJoinLower`: `M226.4 544.6 L218.9 552.5`.

  Both use stroke width 3.7 with round caps. The file already had `#repairedLowerLeftCorner`.
- **Check:** each join was checked at 8× zoom for gaps and nibs.
- **Backup:** the original is `history/mascot.before-bevel-joins.svg`.
- **In the app:** the fixed SVG later produced the app's `assets/brand/mascot.png`, so the fix shows everywhere Remi appears, including Home's profile button.

### 2.4 Production pass in OpenMotion

OpenMotion (a desktop app that builds Remotion/GSAP scenes with an AI agent) was used to produce a polished version as video.

- **Master prompt:** `~/Content/Remi-App/Welcome-Animation/OpenMotion/MASTER_PROMPT.md`. It had already been drafted from the package. Added to it:
  - the corner fix;
  - a production addendum: the pink spark, an onboarding master with the welcome UI, the dark variant, an export list and a review checklist.
- **Driving the app:** the app was relaunched with a local DevTools port (`--remote-debugging-port=9333`) and driven with Playwright from a script (`om.cjs`). That script attached files, set the provider and model, pasted the prompt and read the replies.
- **Problems hit, and their fixes:**

  | Problem | Fix |
  |---|---|
  | Attached MP4s break the chat: OpenMotion turns them into frames that its own check rejects ("…mp4 · 0.5s · frame 1/6 isn't supported") | Sent without the videos |
  | Codex provider: no scenes were ever built | Switched to Claude Code (Opus) after the user signed in with `claude auth login` |
  | The in-app agent is sandboxed and can't read the asset folder; the chat accepts only images and Markdown | Packed the SVG, JSON and preview sources into Markdown files under 256 KB (`assets/06-chat-packs/PACK_1…5`), four per message |
  | Fonts were too large for the agent to paste | Copied the DM Sans files into the project's assets and referenced them with `{{ASSET:…}}` |

- **Review:** the agent couldn't see rendered frames, so every scene was reviewed by rendering it in a browser and stepping its GSAP timeline. Note that `seek(t, false)` is needed, because the default suppresses the render callback. The review covered:
  - frames at the key times;
  - the corner at 7×;
  - layout measurements.
- **Fixes requested after review:**
  - the onboarding tagline collided with the title;
  - the hat sat inside the top safe area;
  - "Sign in" was too tight under the button;
  - the exact positions were then sent, measured with real DM Sans.
- **Outcome:** three scenes in the OpenMotion project "Remi — Welcome Signature": Signature light (4.8 s), Onboarding light (5.8 s) and Signature dark (4.8 s). They aren't exported yet, because exports count against the Free plan. These are marketing and App Store preview material, and the motion reference. A video can't hand Remi off to Home's UI, follow the theme, or react to loading, so the app animates natively.

### 2.5 Planning the app integration

The plan is in `~/Content/Remi-App/Welcome-Animation/LAUNCH_EXPERIENCE_PLAN.md`. It covered:
- a richer greeting;
- welcome on the first launch and on later launches;
- loading progress;
- the handoff to Home: the lemon panel lifting into Home's hero, the wordmark flying to its tag, and Remi hopping into the profile button.

It was then implemented in the app (below). User feedback trimmed it: only the wordmark flies, and every launch plays the full greeting.

### 2.6 The app implementation

All the animation is Reanimated 4 on the UI thread, using `transform` and `opacity` only.

| File | Role |
|---|---|
| `mobile-app/src/components/launch/launch-layout.ts` | Pure geometry and timing: the composition size, resting layout, food landing spots, particle sizes, the greeting timeline, handoff durations. Also the worklet helpers `arc` (quadratic Bézier), `windowed` and `keyframes` (smoothstep between keys, holding the ends exactly). |
| `mobile-app/src/components/launch/launch-context.tsx` | `LaunchProvider`: the handoff clock (`progress`, 0→1), the `swapped` flag, refs to Home's hero and wordmark, and `markHomeReady()`. Hooks for Home: `useLaunchHidden` (its own wordmark stays hidden until the flying one lands) and `useLaunchReveal` (fade and rise during a window of the clock). |
| `mobile-app/src/components/launch/launch-overlay.tsx` | The welcome itself, as a full-screen layer in the root layout above navigation and outside `StartupGate`. |
| `mobile-app/src/screens/home-screen.tsx` | Attaches the refs to the hero and the wordmark tag, and reveals the hero text and content during the handoff. Calls `markHomeReady()` once the hero is laid out and the recipe catalogue has settled. |
| `mobile-app/src/app/_layout.tsx` | `SplashScreen.preventAutoHideAsync()`, a 180 ms native fade, and mounting `LaunchProvider` and `LaunchOverlay`. |
| `mobile-app/app.json` | The splash is plain hero colour with a transparent 3 px image, `assets/images/splash-blank.png` (Expo only applies the colour when an image is set). `CADisableMinimumFrameDurationOnPhone` enables 120 fps. |
| `mobile-app/assets/launch/` | The mascot rig layers (body, glove, eyes, steam) in two colourways (cobalt on lemon, white on cobalt), and white food outlines for tinting. |
| `mobile-app/scripts/test-launch.cjs` | Tests: handoff timing, splash config, the wave starting and ending exactly at 0° with no jumps, food staying on a 375 pt screen beside Remi, and particles gone at landing. |

How the overlay works:
- **Two clocks:**
  - `intro` runs 0→1.8 s linearly, and every greeting element is a pure function of it (rise, wordmark, wave, blink, each food and each particle). That makes it deterministic, like the OpenMotion scenes.
  - `progress` runs 0→1 over 720 ms for the handoff.
- **Start:** the greeting starts when Remi's body and the wordmark images have decoded (600 ms fallback). Only then does the splash fade out, so there is no empty frame.
- **Handoff start:** at `max(Home ready, end of greeting)`.
- **Landing:** a worklet calls Reanimated's `measure()` on Home's hero and wordmark on the UI thread, so the panel lift and the wordmark flight land on real coordinates.
- **Swap:** in the frame the clock reaches 1, `swapped` becomes 1 and Home's own wordmark appears exactly under the flying one. The overlay is then removed.
- **Dark mode:** the wordmark crossfades from white to cobalt over its last 20%, to land on Home's lemon tag.

The rig and food art were generated by `~/Content/Remi-App/Welcome-Animation/make-launch-art.cjs` (sharp) from the fixed `mascot.svg` and the food outline SVGs. Rerun it after changing the source art:

```bash
node ~/Content/Remi-App/Welcome-Animation/make-launch-art.cjs /path/to/mobile-app
```

### 2.7 Verifying on the simulator, and what it caught

Builds ran on an iPhone 17 simulator, with Metro on port 8084. The booted iPhone 18 Pro belonged to another session that uses the same bundle id, so it was left alone. The process:
- Launches were captured as rapid `xcrun simctl io <udid> screenshot` sequences (about 0.38 s apart), assembled into contact sheets, then measured. This was needed because ffmpeg wasn't available.
- The pane browser was useless for timing: the page reported itself hidden, which throttles animation frames.

| Problem | Cause | Fix |
|---|---|---|
| The Xcode project wouldn't open ("Info.plist is a member of more than one group") | The widget target generator with this Xcode version | Prebuild with `REMI_NO_PUSH=1 REMI_NO_SHARE_EXTENSION=1 REMI_NO_WIDGETS=1` (already the documented phone setup) |
| A white flash between the splash and the welcome | The splash auto-hid on the first React render, before the art was decoded | `preventAutoHideAsync`, then hide only once the art has loaded |
| A static logo, then a jump to a different size | Expo draws the splash image aspect-fit inside an `imageWidth` square, and iOS drew its launch snapshot at a different scale and saturation than the app. A first attempt with a square 290 pt image still mismatched | Removed the artwork from the splash. It's plain hero colour, and the welcome draws its own entrance |
| A plain splash showed white | Without an image, Expo's plugin writes `systemBackgroundColor` and ignores the colour set | A transparent 3 px image, so the lemon `SplashScreenBackground` is used |
| Stale launch screens after changes | iOS caches the launch snapshot | Uninstall, reinstall and reboot the simulator when testing splash changes |
| Food and particles never showed on later launches | They only flew when loading was slow, and particles weren't built | Every launch plays the full greeting, and particles were added (user feedback) |
| The mascot flying into the profile button felt busy | — | Only the wordmark flies; the mascot rides the panel and fades (user feedback) |

Final checks: `pnpm typecheck` and `pnpm lint` are clean, and `node --test scripts/test-*.cjs` passes 484 tests with 1 skipped. Each of the two commits was typechecked and tested on its own, in a separate copy of exactly what was staged.

### 2.8 On the phone

A Release build was installed on an iPhone 12 using the steps in [phone-testing.md](phone-testing.md):

```bash
cd mobile-app
REMI_NO_PUSH=1 REMI_NO_SHARE_EXTENSION=1 REMI_NO_WIDGETS=1 npx expo prebuild --platform ios --clean
EXPO_PUBLIC_API_URL=http://<mac-wifi-ip>:3000 xcodebuild -workspace ios/Remi.xcworkspace -scheme Remi \
  -configuration Release -destination 'id=<device-udid>' -derivedDataPath ios/build/device \
  DEVELOPMENT_TEAM=<team-id> CODE_SIGN_STYLE=Automatic -allowProvisioningUpdates build
xcrun devicectl device install app --device <device-udid> ios/build/device/Build/Products/Release-iphoneos/Remi.app
xcrun devicectl device process launch --device <device-udid> --terminate-existing com.remi.cookbook.independent
```

A launch screen change only appears after a native rebuild. To see the welcome again, swipe Remi away in the app switcher and reopen it.

## 3. Tools and what each was for

| Tool | Used for |
|---|---|
| **Open-Generative-AI** (`~/Projects/Open-Generative-AI`), its `local-ai:generate` handler with sd.cpp + DreamShaper 8 | Generating the kitchen doodles for the web prototype, locally, with no keys or paid services |
| **sharp** (from Open-Generative-AI's `node_modules`, not an app dependency) | Converting renders to cobalt line art, rendering the SVG rig layers and food outlines, building contact sheets, measuring screenshots |
| **OpenMotion** desktop app, with the Claude Code (Opus) provider | Building the Signature, Onboarding and Dark motion masters from the master prompt |
| **Playwright** over the Chrome DevTools Protocol (`--remote-debugging-port`) | Driving OpenMotion's UI: attaching files, choosing the provider and model, sending prompts, reading replies |
| **Claude Code CLI** (`claude auth login`) | The sign-in OpenMotion's Claude provider uses |
| **The built-in browser pane** with small static servers | Previewing the web prototype, and stepping the OpenMotion scenes' GSAP timelines frame by frame |
| **Reanimated 4, react-native-worklets, expo-image, expo-splash-screen** (already in the app) | The native welcome: UI-thread animation, `measure()`, image layers and tinting, splash control. No new dependency was added. |
| **Expo prebuild, xcodebuild, `xcrun simctl`, `xcrun devicectl`** | Native builds, simulator launches and screen capture, installing on the iPhone |
| **graphify** | Mapping the app's launch, startup gate, onboarding and Home hero code before changing it, and updating the code graph afterwards |
| **node:test** + TypeScript transpile (the repo's existing test style) | `scripts/test-launch.cjs`, and mocking the launch modules in `scripts/test-backend-kitchen.cjs` |

## 4. Skills and what each was for

| Skill | Used for |
|---|---|
| `karpathy-guidelines` | Keeping changes surgical: stage only what belongs to the task, verify each commit on its own |
| `animate` (Emil Kowalski) | Web motion decisions for the prototype: gate, purpose, curves, durations, stagger, reduced motion |
| `animate-expo` (Emil Kowalski) | The native design: keep motion on the UI thread, transform and opacity only, timing versus springs, no haptic on an entrance the user didn't cause, reduced motion |
| `impeccable` | Layout and type rules from PRODUCT.md and DESIGN.md: hero colour, 20 pt gutter, safe areas, the onboarding text layout |
| `design-taste-frontend` (Taste) | Art direction for the prototype: the idea from the subject (the food Remi manages gathers around him), no decorative noise |
| `computer-use` | Read first. Its desktop tools weren't available in this session, which is why OpenMotion was driven over DevTools instead |

## 5. Changing it later

- **Timing:** edit `GREETING`, `WAVE_ANGLES`, `HANDOFF_MS` and the other values in `launch-layout.ts`. `scripts/test-launch.cjs` checks that food still lands before the greeting ends and that the wave still ends at rest.
- **Art:** change the SVGs under `~/Content/Remi-App/Welcome-Animation/OpenMotion/assets/02-vector`, rerun `make-launch-art.cjs`, and check `assets/launch/` and `assets/brand/mascot.png`.
- **Splash colour:** edit the `expo-splash-screen` entry in `app.json`, then prebuild and rebuild natively. JS reloads don't change it.
- **Not built yet** (from the plan):
  - eyes that follow the food, a spoon counter-swing and a ground line;
  - the egg and whisk;
  - turning onboarding screen 0 into the welcome's end state;
  - a handoff from the onboarding "done" card;
  - optional sound.
- **Known limits:**
  - The splash yellow on the simulator reads slightly more saturated than the app's yellow. The 180 ms fade covers it; check on a real device.
  - The OpenMotion masters are not exported.
