# Media feature inventory

The table links to each original tool. The control sample records visible labels from a clean browser session before supplying a file. Additional states can appear after import. “Registered” identifies a callable implementation in this build. Fixture labels identify routes exercised by the broad result audits. For other focused checks and remaining control-level evidence, see the [verification ledger](../verification.md).

| Source feature | Source evidence and visible controls | Local implementation and acceptance |
| --- | --- | --- |
| [GIF Maker](https://jellykit.site/tools/gif-maker/) | Choose files | **Passed Image output, Media output fixture.** Arrange images and assign individual frame durations for an animated GIF. Decode frames with disposal rules or encode the ordered images with timing. Reopen the exported animation and compare frame count, timing and loop behavior. |
| [GIF Frame Extractor](https://jellykit.site/tools/gif-frames/) | Choose file | **Passed Image output, Media output fixture.** Decode animated GIF frames, preserving compositing and transparency. Decode frames with disposal rules or encode the ordered images with timing. Reopen the exported animation and compare frame count, timing and loop behavior. |
| [Webcam Photo](https://jellykit.site/tools/webcam-photo/) | Take photo · Screen · Webcam · Voice · Photo · Mirror preview | **Passed Media output fixture.** Take a snapshot after a countdown. Use browser decoders and local media streams, preview the selection and expose actual codec support. Reopen the output, inspect dimensions, playback duration and audio tracks. Stop capture on exit. |
| [Tone Generator](https://jellykit.site/tools/tone-generator/) | Save WAV · Play · Tone · Noise · Sweep · Binaural | **Passed Media output fixture.** Generate a sine, square, triangle or sawtooth WAV. Decode or synthesize PCM, process each channel and export with a truthful sample rate. Compare tone frequency, waveform, peak and sample count against a known fixture. |
| [White / Pink / Brown Noise](https://jellykit.site/tools/noise-generator/) | Save WAV · Play · Tone · Noise · Sweep · Binaural | **Passed Media output fixture.** Generate colored noise at a chosen duration and sample rate. Decode or synthesize PCM, process each channel and export with a truthful sample rate. Compare tone frequency, waveform, peak and sample count against a known fixture. |
| [Metronome](https://jellykit.site/tools/metronome/) | Save WAV · Play · Tone · Noise · Sweep · Binaural | **Passed Media output fixture.** Generate accented metronome clicks as a WAV track. Decode or synthesize PCM, process each channel and export with a truthful sample rate. Compare tone frequency, waveform, peak and sample count against a known fixture. |
| [Audio Inspector](https://jellykit.site/tools/audio-inspector/) | Choose file | **Passed Reopened file, Media output fixture.** Decode audio, report duration and channel layout, and render a waveform. Decode or synthesize PCM, process each channel and export with a truthful sample rate. Compare tone frequency, waveform, peak and sample count against a known fixture. |
| [Audio Trimmer](https://jellykit.site/tools/audio-trimmer/) | Choose file | **Passed Reopened file, Media output fixture.** Save a selected audio interval as WAV. Decode or synthesize PCM, process each channel and export with a truthful sample rate. Compare tone frequency, waveform, peak and sample count against a known fixture. |
| [Video Frame Extractor](https://jellykit.site/tools/video-frames/) | Choose file | **Passed Media output fixture.** Capture frames at a specified time or interval. Use browser decoders and local media streams, preview the selection and expose actual codec support. Reopen the output, inspect dimensions, playback duration and audio tracks. Stop capture on exit. |
| [Waveform Viewer](https://jellykit.site/tools/audio-waveform/) | Choose file | **Passed Reopened file, Media output fixture.** Decode audio, report duration and channel layout, and render a waveform. Decode or synthesize PCM, process each channel and export with a truthful sample rate. Compare tone frequency, waveform, peak and sample count against a known fixture. |
| [Video Metadata](https://jellykit.site/tools/video-inspector/) | Choose file | **Passed Media output fixture.** Inspect duration, dimensions and source media type. Use browser decoders and local media streams, preview the selection and expose actual codec support. Reopen the output, inspect dimensions, playback duration and audio tracks. Stop capture on exit. |
| [Video Thumbnails](https://jellykit.site/tools/video-thumbnails/) | Choose file | **Passed Media output fixture.** Generate a labeled grid of evenly spaced video frames. Use browser decoders and local media streams, preview the selection and expose actual codec support. Reopen the output, inspect dimensions, playback duration and audio tracks. Stop capture on exit. |
| [Video to GIF](https://jellykit.site/tools/video-to-gif/) | Choose file | **Passed Media output fixture.** Turn a short interval into an animated GIF. Use browser decoders and local media streams, preview the selection and expose actual codec support. Reopen the output, inspect dimensions, playback duration and audio tracks. Stop capture on exit. |
| [Audio Spectrogram](https://jellykit.site/tools/audio-spectrogram/) | Choose file | **Passed Media output fixture.** Render a linear or logarithmic time-frequency heatmap with configurable FFT size and noise floor. Decode or synthesize PCM, process each channel and export with a truthful sample rate. Compare tone frequency, waveform, peak and sample count against a known fixture. |
| [Extract Audio from Video](https://jellykit.site/tools/extract-audio/) | Choose file | **Passed Media output fixture.** Decode a video’s audio, with optional trim and fades. Decode or synthesize PCM, process each channel and export with a truthful sample rate. Compare tone frequency, waveform, peak and sample count against a known fixture. |
| [Change Audio Volume](https://jellykit.site/tools/audio-volume/) | Choose file | **Passed Reopened file, Media output fixture.** Adjust volume in decibels and optionally apply fades. Decode or synthesize PCM, process each channel and export with a truthful sample rate. Compare tone frequency, waveform, peak and sample count against a known fixture. |
| [Audio Fade In / Out](https://jellykit.site/tools/audio-fade/) | Choose file | **Passed Reopened file, Media output fixture.** Apply volume ramps to both ends of the clip. Decode or synthesize PCM, process each channel and export with a truthful sample rate. Compare tone frequency, waveform, peak and sample count against a known fixture. |
| [Trim Video](https://jellykit.site/tools/video-trim/) | Choose file | **Passed Media output, File studios fixture.** Re-encode a selected segment with its audio. Use browser decoders and local media streams, preview the selection and expose actual codec support. Reopen the output, inspect dimensions, playback duration and audio tracks. Stop capture on exit. |
| [Crop Video](https://jellykit.site/tools/video-crop/) | Choose file | **Passed Media output, Interactive crop fixture.** Move and resize a selection directly on the video preview, or enter its dimensions. Use browser decoders and local media streams, preview the selection and expose actual codec support. Reopen the output, inspect dimensions, playback duration and audio tracks. Stop capture on exit. |
| [Compress Video](https://jellykit.site/tools/video-compress/) | Choose file | **Passed Media output fixture.** Re-encode at lower resolution and bitrate. Use browser decoders and local media streams, preview the selection and expose actual codec support. Reopen the output, inspect dimensions, playback duration and audio tracks. Stop capture on exit. |
| [Resize Video](https://jellykit.site/tools/video-resize/) | Choose file | **Passed Media output fixture.** Scale a video while preserving its aspect ratio. Use browser decoders and local media streams, preview the selection and expose actual codec support. Reopen the output, inspect dimensions, playback duration and audio tracks. Stop capture on exit. |
| [Remove Audio from Video](https://jellykit.site/tools/mute-video/) | Choose file | **Passed Media output fixture.** Re-encode the video with no audio track. Use browser decoders and local media streams, preview the selection and expose actual codec support. Reopen the output, inspect dimensions, playback duration and audio tracks. Stop capture on exit. |
| [Images to GIF](https://jellykit.site/tools/gif-maker-media/) | Choose files | **Passed Media output fixture.** Arrange images and assign individual frame durations for an animated GIF. Decode frames with disposal rules or encode the ordered images with timing. Reopen the exported animation and compare frame count, timing and loop behavior. |
| [Screen Recorder](https://jellykit.site/tools/screen-recorder/) | Record · Screen · Webcam · Voice · Photo · Include tab/system audio | **Passed Media output fixture.** Preview and record a chosen display surface with pause, resume and stop controls. Use browser decoders and local media streams, preview the selection and expose actual codec support. Reopen the output, inspect dimensions, playback duration and audio tracks. Stop capture on exit. |
| [Webcam Recorder](https://jellykit.site/tools/webcam-recorder/) | Record · Screen · Webcam · Voice · Photo · Record microphone | **Passed Media output fixture.** Preview and record your camera and microphone with pause, resume and stop controls. Use browser decoders and local media streams, preview the selection and expose actual codec support. Reopen the output, inspect dimensions, playback duration and audio tracks. Stop capture on exit. |
| [Voice Recorder](https://jellykit.site/tools/voice-recorder/) | Record · Screen · Webcam · Voice · Photo · Test microphone | **Passed Media output fixture.** Record your microphone with a live level meter and pause, resume and stop controls. Decode or synthesize PCM, process each channel and export with a truthful sample rate. Compare tone frequency, waveform, peak and sample count against a known fixture. |
| [Change Audio Speed](https://jellykit.site/tools/audio-speed/) | Choose file | **Passed Reopened file, Media output fixture.** Change playback speed and pitch together. Decode or synthesize PCM, process each channel and export with a truthful sample rate. Compare tone frequency, waveform, peak and sample count against a known fixture. |
| [Change Tempo (Keep Pitch)](https://jellykit.site/tools/audio-tempo/) | Choose file | **Passed Media output fixture.** Change clip duration with a waveform-aligned overlap-add stretch. Decode or synthesize PCM, process each channel and export with a truthful sample rate. Compare tone frequency, waveform, peak and sample count against a known fixture. |
| [Pitch Shifter](https://jellykit.site/tools/audio-pitch/) | Choose file | **Passed Media output fixture.** Shift pitch by semitones and restore the clip’s original duration. Decode or synthesize PCM, process each channel and export with a truthful sample rate. Compare tone frequency, waveform, peak and sample count against a known fixture. |
| [Reverse Audio](https://jellykit.site/tools/reverse-audio/) | Choose file | **Passed Reopened file, Media output fixture.** Play the complete waveform backwards. Decode or synthesize PCM, process each channel and export with a truthful sample rate. Compare tone frequency, waveform, peak and sample count against a known fixture. |
| [Normalize Audio](https://jellykit.site/tools/normalize-audio/) | Choose file | **Passed Reopened file, Media output fixture.** Scale all channels so the highest peak reaches a target level. Decode or synthesize PCM, process each channel and export with a truthful sample rate. Compare tone frequency, waveform, peak and sample count against a known fixture. |
| [Remove Silence](https://jellykit.site/tools/remove-silence/) | Choose file | **Passed Media output fixture.** Trim silent starts and ends and optionally remove long quiet passages within the clip. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Stereo ↔ Mono](https://jellykit.site/tools/stereo-to-mono/) | Choose file | **Passed Reopened file, Media output fixture.** Mix all channels, duplicate mono, swap stereo or extract a side. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Audio to WAV Converter](https://jellykit.site/tools/audio-converter/) | Choose file | **Passed Reopened file, Media output fixture.** Decode audio and export as PCM or floating-point WAV. Decode or synthesize PCM, process each channel and export with a truthful sample rate. Compare tone frequency, waveform, peak and sample count against a known fixture. |
| [Audio Joiner](https://jellykit.site/tools/audio-joiner/) | Choose files | **Passed Reopened file, Media output fixture.** Join clips in selection order with gaps or overlap crossfades. Decode or synthesize PCM, process each channel and export with a truthful sample rate. Compare tone frequency, waveform, peak and sample count against a known fixture. |
| [Frequency Sweep](https://jellykit.site/tools/frequency-sweep/) | Save WAV · Play · Tone · Noise · Sweep · Binaural | **Passed Media output fixture.** Generate a linear sweep between two frequencies. Decode or synthesize PCM, process each channel and export with a truthful sample rate. Compare tone frequency, waveform, peak and sample count against a known fixture. |
| [Binaural Beats](https://jellykit.site/tools/binaural-beats/) | Save WAV · Play · Tone · Noise · Sweep · Binaural | **Passed Media output fixture.** Generate two nearby frequencies, one per stereo channel. Decode or synthesize PCM, process each channel and export with a truthful sample rate. Compare tone frequency, waveform, peak and sample count against a known fixture. |
| [DTMF Tone Generator](https://jellykit.site/tools/dtmf-generator/) | Save WAV · Play · Tone · Noise · Sweep · Binaural | **Passed Media output fixture.** Generate keypad tones for a number string. Decode or synthesize PCM, process each channel and export with a truthful sample rate. Compare tone frequency, waveform, peak and sample count against a known fixture. |
| [Rotate / Flip Video](https://jellykit.site/tools/video-rotate/) | Choose file | **Passed Media output fixture.** Rotate or mirror a video. Use browser decoders and local media streams, preview the selection and expose actual codec support. Reopen the output, inspect dimensions, playback duration and audio tracks. Stop capture on exit. |
| [Change Video Speed](https://jellykit.site/tools/video-speed/) | Choose file | **Passed Media output fixture.** Change playback speed using the browser’s pitch-preserving playback. Use browser decoders and local media streams, preview the selection and expose actual codec support. Reopen the output, inspect dimensions, playback duration and audio tracks. Stop capture on exit. |
| [Video Converter (WebM / MP4)](https://jellykit.site/tools/video-converter/) | Choose file | **Passed Media output fixture.** Encode video in a supported browser recording container. Use browser decoders and local media streams, preview the selection and expose actual codec support. Reopen the output, inspect dimensions, playback duration and audio tracks. Stop capture on exit. |

## Observed controls by tool

These are functional labels grouped from the reference interface. Repeated navigation, copy buttons, sample values and article headings are omitted. The second sample appears only where the fixture exposed a different state. A label records an affordance, and output correctness still requires a test.

### GIF Maker

On open · Choose files

With a synthetic PNG · Add frames · Make GIF · TIMING · Frame duration · Loop forever · SIZE · Width · Fit · Fill · 64 · 128 · 256 · FRAMES · 1 · Move up · Move down · Remove frame 1

### GIF Frame Extractor

On open · Choose file

With a synthetic GIF · Close · Download 1 frames · Download this frame

### Webcam Photo

On open · Take photo · Screen · Webcam · Voice · Photo · Mirror preview · Start camera

### Tone Generator

On open · Save WAV · Play · Tone · Noise · Sweep · Binaural · DTMF · Metronome · Frequency (Hz) · Frequency · A4 · C4 · Hum 50 · Hum 60 · 1 kHz · Mosquito 17k · Sine · Square · Sawtooth · Triangle · Volume · Length when saved

### White / Pink / Brown Noise

On open · Save WAV · Play · Tone · Noise · Sweep · Binaural · DTMF · Metronome · White · Pink · Brown · Volume · Length when saved

### Metronome

On open · Save WAV · Play · Tone · Noise · Sweep · Binaural · DTMF · Metronome · Tempo · 2/4 · 3/4 · 4/4 · 5/4 · 6/4 · 7/4 · Volume · Length when saved

### Audio Inspector

On open · Choose file

With a synthetic WAV · Close · Waveform PNG

### Audio Trimmer

On open · Choose file

With a synthetic WEBM · Close · Save WAV

### Video Frame Extractor

On open · Choose file

With a synthetic WEBM · Close · Current frame · Many frames · Thumbnail sheet · JPEG · PNG · Save current frame

### Waveform Viewer

On open · Choose file

With a synthetic WAV · Close · Waveform PNG · Waveform color · Waveform color hex value · Background · Background hex value

### Video Metadata

On open · Choose file

With a synthetic WEBM · Close · Current frame · Many frames · Thumbnail sheet · JPEG · PNG · Save current frame

### Video Thumbnails

On open · Choose file

With a synthetic WEBM · Close · Current frame · Many frames · Thumbnail sheet · JPEG · PNG · Frames · Columns · Make thumbnail sheet

### Video to GIF

On open · Choose file

With a synthetic GIF · Close · Download GIF

### Audio Spectrogram

On open · Choose file

With a synthetic WEBM · Close · PNG · Logarithmic · Linear · Fast · Balanced · Fine · Noise floor

### Extract Audio from Video

On open · Choose file

With a synthetic WEBM · Close · Save WAV

### Change Audio Volume

On open · Choose file

With a synthetic WEBM · Close · Save WAV

### Audio Fade In / Out

On open · Choose file

With a synthetic WEBM · Close · Save WAV

### Trim Video

On open · Choose file

With a synthetic WEBM · Close · Export · TRIM · Start · End · CROP · Original · 1:1 · 9:16 · 4:5 · 16:9 · 4:3 · ROTATE & SPEED · Rotate · 0° · 90° ↻ · 180° · 90° ↺ · Flip horizontal · Flip vertical · Double-click to reset · OUTPUT · Size · Quality · High · Medium · Small file · Frame rate · 24 · 30 · 60 · Remove audio · Format · WEBM · MP4

### Crop Video

On open · Choose file

With a synthetic WEBM · Close · Export · TRIM · Start · End · CROP · Original · 1:1 · 9:16 · 4:5 · 16:9 · 4:3 · Horizontal position · Vertical position · ROTATE & SPEED · Rotate · 0° · 90° ↻ · 180° · 90° ↺ · Flip horizontal · Flip vertical · Double-click to reset · OUTPUT · Size · Quality · High · Medium · Small file · Frame rate · 24 · 30 · 60 · Remove audio · Format · WEBM · MP4

### Compress Video

On open · Choose file

With a synthetic WEBM · Close · Export · TRIM · Start · End · CROP · Original · 1:1 · 9:16 · 4:5 · 16:9 · 4:3 · ROTATE & SPEED · Rotate · 0° · 90° ↻ · 180° · 90° ↺ · Flip horizontal · Flip vertical · Double-click to reset · OUTPUT · Size · Quality · High · Medium · Small file · Frame rate · 24 · 30 · 60 · Remove audio · Format · WEBM · MP4

### Resize Video

On open · Choose file

With a synthetic WEBM · Close · Export · TRIM · Start · End · CROP · Original · 1:1 · 9:16 · 4:5 · 16:9 · 4:3 · ROTATE & SPEED · Rotate · 0° · 90° ↻ · 180° · 90° ↺ · Flip horizontal · Flip vertical · Double-click to reset · OUTPUT · Size · Quality · High · Medium · Small file · Frame rate · 24 · 30 · 60 · Remove audio · Format · WEBM · MP4

### Remove Audio from Video

On open · Choose file

With a synthetic WEBM · Close · Export · TRIM · Start · End · CROP · Original · 1:1 · 9:16 · 4:5 · 16:9 · 4:3 · ROTATE & SPEED · Rotate · 0° · 90° ↻ · 180° · 90° ↺ · Flip horizontal · Flip vertical · Double-click to reset · OUTPUT · Size · Quality · High · Medium · Small file · Frame rate · 24 · 30 · 60 · Remove audio · Format · WEBM · MP4

### Images to GIF

On open · Choose files

With a synthetic PNG · Add frames · Make GIF · TIMING · Frame duration · Loop forever · SIZE · Width · Fit · Fill · 64 · 128 · 256 · FRAMES · 1 · Move up · Move down · Remove frame 1

### Screen Recorder

On open · Record · Screen · Webcam · Voice · Photo · Include tab/system audio · Include microphone

### Webcam Recorder

On open · Record · Screen · Webcam · Voice · Photo · Record microphone · Mirror preview · Start camera

### Voice Recorder

On open · Record · Screen · Webcam · Voice · Photo · Test microphone

### Change Audio Speed

On open · Choose file

With a synthetic WEBM · Close · Save WAV · Effect · Speed / Tempo (keep pitch) / Pitch / Reverse / Normalize / Remove silence / Chan… · Double-click to reset · WAV bit depth · 16-bit · 24-bit · 32-bit float

### Change Tempo (Keep Pitch)

On open · Choose file

With a synthetic WEBM · Close · Save WAV · Effect · Speed / Tempo (keep pitch) / Pitch / Reverse / Normalize / Remove silence / Chan… · Double-click to reset · WAV bit depth · 16-bit · 24-bit · 32-bit float

### Pitch Shifter

On open · Choose file

With a synthetic WEBM · Close · Save WAV · Effect · Speed / Tempo (keep pitch) / Pitch / Reverse / Normalize / Remove silence / Chan… · Double-click to reset · WAV bit depth · 16-bit · 24-bit · 32-bit float

### Reverse Audio

On open · Choose file

With a synthetic WEBM · Close · Save WAV · Effect · Speed / Tempo (keep pitch) / Pitch / Reverse / Normalize / Remove silence / Chan… · WAV bit depth · 16-bit · 24-bit · 32-bit float

### Normalize Audio

On open · Choose file

With a synthetic WEBM · Close · Save WAV · Effect · Speed / Tempo (keep pitch) / Pitch / Reverse / Normalize / Remove silence / Chan… · Target peak · WAV bit depth · 16-bit · 24-bit · 32-bit float

### Remove Silence

On open · Choose file

With a synthetic WEBM · Close · Save WAV · Effect · Speed / Tempo (keep pitch) / Pitch / Reverse / Normalize / Remove silence / Chan… · Silence below · Shorten pauses longer than · Only trim the start and end · WAV bit depth · 16-bit · 24-bit · 32-bit float

### Stereo ↔ Mono

On open · Choose file

With a synthetic WEBM · Close · Save WAV · Effect · Speed / Tempo (keep pitch) / Pitch / Reverse / Normalize / Remove silence / Chan… · Mix to mono · Mono → stereo · Swap L/R · Left only · Right only · WAV bit depth · 16-bit · 24-bit · 32-bit float

### Audio to WAV Converter

On open · Choose file

With a synthetic WEBM · Close · Save WAV · Effect · Speed / Tempo (keep pitch) / Pitch / Reverse / Normalize / Remove silence / Chan… · WAV bit depth · 16-bit · 24-bit · 32-bit float

### Audio Joiner

On open · Choose files

### Frequency Sweep

On open · Save WAV · Play · Tone · Noise · Sweep · Binaural · DTMF · Metronome · From (Hz) · To (Hz) · Volume · Length when saved

### Binaural Beats

On open · Save WAV · Play · Tone · Noise · Sweep · Binaural · DTMF · Metronome · Frequency (Hz) · Frequency · A4 · C4 · Hum 50 · Hum 60 · 1 kHz · Mosquito 17k · Beat frequency (right ear offset) · Volume · Length when saved

### DTMF Tone Generator

On open · Save WAV · Play · Tone · Noise · Sweep · Binaural · DTMF · Metronome · Digits · Volume

### Rotate / Flip Video

On open · Choose file

With a synthetic WEBM · Close · Export · TRIM · Start · End · CROP · Original · 1:1 · 9:16 · 4:5 · 16:9 · 4:3 · ROTATE & SPEED · Rotate · 0° · 90° ↻ · 180° · 90° ↺ · Flip horizontal · Flip vertical · Double-click to reset · OUTPUT · Size · Quality · High · Medium · Small file · Frame rate · 24 · 30 · 60 · Remove audio · Format · WEBM · MP4

### Change Video Speed

On open · Choose file

With a synthetic WEBM · Close · Export · TRIM · Start · End · CROP · Original · 1:1 · 9:16 · 4:5 · 16:9 · 4:3 · ROTATE & SPEED · Rotate · 0° · 90° ↻ · 180° · 90° ↺ · Flip horizontal · Flip vertical · Double-click to reset · OUTPUT · Size · Quality · High · Medium · Small file · Frame rate · 24 · 30 · 60 · Remove audio · Format · WEBM · MP4

### Video Converter (WebM / MP4)

On open · Choose file

With a synthetic WEBM · Close · Export · TRIM · Start · End · CROP · Original · 1:1 · 9:16 · 4:5 · 16:9 · 4:3 · ROTATE & SPEED · Rotate · 0° · 90° ↻ · 180° · 90° ↺ · Flip horizontal · Flip vertical · Double-click to reset · OUTPUT · Size · Quality · High · Medium · Small file · Frame rate · 24 · 30 · 60 · Remove audio · Format · WEBM · MP4
