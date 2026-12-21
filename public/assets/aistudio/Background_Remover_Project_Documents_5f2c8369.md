# Background Remover: Project Documents

Version 1.0, 21 December 2026. Based on the master prompt (v6) and the Stitch design export.

## 1. Product Requirements Document (PRD)

### Product

A free website that removes image backgrounds with AI inside the visitor’s browser. No account, no upload, no storage.

### Users

Anyone who needs a transparent PNG: online sellers, students, designers and social media users, on desktop or mobile.

### Goals

- A first-time visitor can upload, process and download without instructions.
- Image data never leaves the device.
- The site runs as static files with no paid API.

### Features

| ID | Feature | Acceptance criteria | Priority |
| --- | --- | --- | --- |
| F1 | Upload | Drag and drop or browse; JPG, JPEG, PNG, WebP; up to 20 MB | Must |
| F2 | Preview | Shows image, filename and size; replace and remove work | Must |
| F3 | Background removal | Real model output, not colour guessing | Must |
| F4 | Progress and cancel | Percentage only for measurable work; cancel stops processing | Must |
| F5 | Result | Before/after slider on checkerboard | Must |
| F6 | Download | Transparent PNG at original dimensions where possible | Must |
| F7 | Errors | Clear message and next step | Must |
| F8 | Zoom controls | Zoom in, zoom out, fit | Should |
| F9 | Content sections | How it works, why use it, privacy, formats, FAQ, footer | Must |

### Out of scope

Accounts, image history, admin panel, database, analytics, payments, batch processing and manual mask editing.

## 2. Technical Requirements Document (TRD)

### Stack

React, TypeScript (strict), Vite, Tailwind CSS, Lucide React, ONNX Runtime Web, Web Worker, Cloudflare Pages.

### Architecture

| Module | Job |
| --- | --- |
| UI components | Screens and user actions |
| Image service | Validate, decode, apply orientation, resize for the model |
| Inference worker | Load model, run WebGPU with WASM fallback |
| Export service | Apply mask to the original image and create the PNG |

Processing: decode the file, resize a copy to 1024 x 1024, run the model, scale the mask back, apply it as the alpha channel, export PNG.

### Model: decide before Phase 3

RMBG-1.4 is free for non-commercial use only. Commercial use needs an agreement with BRIA. For a commercial site, either buy that licence or choose a model whose licence allows commercial use, and check the licence of the exact weights.

RMBG-1.4 ONNX sizes: full 176 MB, fp16 88.2 MB, quantized 44.4 MB. Cloudflare Pages allows at most 25 MiB per file, so the model cannot be served as a single Pages asset. Load it from the model host and cache it with the browser Cache API. Only model files are cached, never images.

### Limits and performance

- Maximum file size: 20 MB.
- Proposed maximum dimensions: 40 megapixels; test on real phones and lower if needed.
- Load the model only when the user needs processing.
- Run inference in a worker so the page stays responsive.
- Release object URLs, bitmaps and tensors after use.

### Security and privacy

- Content Security Policy that allows connections only to the site itself and the model host (including its download domain).
- Self-host fonts, icons, styles and the ONNX Runtime WASM files. The Stitch HTML is a visual reference; do not ship its CDN scripts.
- No analytics, trackers or image upload code.
- The model host can see a visitor’s IP address when the model downloads. The privacy text should say so.

## 3. App Flow

### User flow

1. Open Home.
2. Drop or browse an image.
3. The app validates it. If invalid, show the error and return to upload.
4. Image selected screen: **Remove background**, **Replace image** or **Remove image**.
5. Processing screen: load model (first time), then remove background. **Cancel** returns to Image selected.
6. Result screen: compare, zoom, **Download PNG**.
7. **Process another image** clears memory and returns to Home.

### Error paths

| Case | Message | Next step |
| --- | --- | --- |
| Wrong type | This file type isn’t supported. | Choose JPG, PNG or WebP |
| Too large | This image is over 20 MB. | Choose a smaller one |
| Damaged file | This image couldn’t be opened. | Try another image |
| Model fails | The AI model didn’t load. | Check connection and retry |
| Low memory | Your device ran out of memory. | Try a smaller image |

### Admin experience

There is no admin panel or admin login. The owner changes content and settings in the code, pushes to Git, and Cloudflare Pages deploys it. A broken release is fixed by rolling back to an earlier deployment in Cloudflare.

## 4. UI/UX Design Brief

### Direction

Simple, calm and professional. The image is the focus, with one filled button per screen.

### Design tokens

| Token | Value |
| --- | --- |
| Primary / hover | #5B3DF5 / #4A2FD6 |
| Primary tint | #F1EEFF |
| Background / surface | #F7F7FA / #FFFFFF |
| Text / secondary | #17162B / #5F5E72 |
| Border | #E4E3EC |
| Success / error | #137A4B / #B42318 |
| Font | Plus Jakarta Sans |
| Headings | H1 44px (30px mobile), H2 28px |
| Body | 16px, small 14px |
| Radius | Buttons 12px, cards 16px |
| Layout | Max 1080px, 8px grid |

### Screens

Home, Image selected, Processing, Result and Errors. The Stitch export is the visual reference for these.

### Behaviour and accessibility

- Buttons at least 48px tall.
- Keyboard access for upload and slider, with visible focus.
- Status and errors announced to screen readers.
- Transitions of 150 to 200ms; respect reduced motion.
- Sentence case and plain wording.

## 5. Backend Schema

This project has **no backend, no database, no tables and no API**. Adding any would break the zero-storage requirement. The only data lives in browser memory while the tab is open.

### Client-side data model

```ts
type Status = 'idle' | 'selected' | 'loadingModel'
  | 'processing' | 'done' | 'error';

type ErrorCode = 'type' | 'size' | 'decode' | 'model' | 'memory';

interface AppState {
  status: Status;
  file?: File;
  originalUrl?: string;
  resultBlob?: Blob;
  resultUrl?: string;
  modelProgress?: number; // 0 to 100
  error?: ErrorCode;
}
```

### Worker messages

| Direction | Message | Data |
| --- | --- | --- |
| App to worker | process | Image bitmap |
| Worker to app | progress | Model download percentage |
| Worker to app | status | Loading or processing |
| Worker to app | result | Mask |
| Worker to app | error | Error code |

To cancel, the app terminates the worker and creates a new one when needed.

## 6. Implementation Plan

Finish, test and report each phase before starting the next.

| Phase | Work | Done when |
| --- | --- | --- |
| 1. Landing page | Layout, header, hero, sections, responsive UI | Matches design on desktop and mobile |
| 2. Upload | Drag and drop, validation, preview | All valid and invalid file tests pass |
| 3. AI engine | Model, worker, WebGPU and WASM | Real mask on both paths |
| 4. PNG export | Alpha channel and download | Transparent PNG at correct size |
| 5. Editor | Slider and zoom | Works with mouse, touch and keyboard |
| 6. Privacy | Cleanup, CSP, network check | No image data in any request |
| 7. Mobile | Touch and image handling | Tested on Android and iPhone |
| 8. Performance | Caching and memory | Repeated images run without crashes |
| 9. QA | Full test list from the master prompt | All tests pass or issues are recorded |
| 10. Deployment | Build and Cloudflare Pages | Live site verified |

### Main risks

| Risk | Action |
| --- | --- |
| Model licence | Decide before Phase 3 |
| Large first download | Show real progress and cache the model |
| Weak phones run out of memory | Limit dimensions and test early |
| WebGPU unavailable | Fall back to WASM |

### Next step

Start Phase 1 only.
