# Cinematic introduction

- Source supplied by the user: `C:\Users\boshr\Downloads\1214(1).mp4`.
- `nablus-story-original.mp4` is an unchanged copy: 1920 × 1080, 30 fps, 45.348 seconds, original AAC stereo audio.
- SHA-256 of both the supplied file and bundled copy: `8A0F8ACC00FBF79B973E207BCFC44F7C1F56CD605DD3D764C372564AD63260AE`.
- `poster.jpg` is a separate extracted preview; the original film was not cropped, trimmed, re-encoded, silenced, or watermarked by this implementation. Marks already present in the supplied film remain intact.
- `subtitles.en.vtt` contains the English translation of the Arabic narration, timed using local Whisper Small word timestamps. The English wording was translated from the Arabic transcription, correcting the speech model's literal English mistranslations of *craft*, *generations*, and the company name.
- Each of the 12 website languages has its own `subtitles.<language>.vtt` and generated JSON mirror. Dutch, German, Simplified Chinese, Korean, Spanish, Indonesian, and Malay have complete translations of the narration below. Turkish, Japanese and Finnish keep the previous reviewed caption wording; Arabic uses the saved narration transcript. English wording is unchanged. Every track retains the original 12 cue identifiers, start/end timestamps, and silent gaps.
- After editing a VTT, run `node scripts/sync-intro-subtitles.cjs`; verify all tracks and native mirrors with `--check`. Timings must continue to match the original English track.
- No speech transcription or paid AI service is needed at runtime. Subtitle generation used a free, locally run model.

## Arabic narration used for translation

| Time | Narration |
| --- | --- |
| 00.00–03.90 | من قلب فلسطين، وبين أشجار الزيتون العريقة |
| 03.90–07.10 | بدأت حكاية تناقلتها الأجيال |
| 07.10–08.96 | وفي مدينة نابلس |
| 08.96–13.20 | أصبحت صناعة الصابون أكثر من مجرد حرفة |
| 13.20–15.90 | بل جزءاً من هويتنا وتراثنا |
| 15.90–19.16 | من زيت الزيتون وبخبرة الأجيال |
| 19.16–21.42 | يولد الصابون النابلسي |
| 21.42–24.28 | حاملاً معه حكاية الأصالة |
| 24.28–29.28 | واليوم تواصل شركة نابلس لصناعة الصابون هذه الحكاية |
| 29.28–34.40 | بمنتجات تجمع بين أصالة الماضي وابتكار الحاضر |
| 34.40–37.64 | نابلس، لكل صابونة حكاية |
| 37.80–41.42 | والآن حان دورك لتصنع حكايتك |

The final seconds contain no further transcribed narration, so subtitles end before the film ends.

## Behavior

The website displays the welcome film on every opening or reload, including returning visitors who watched or skipped it previously. Completing or skipping closes the film for the current visit; navigating between sections does not reopen it. The legacy `nablus-cinematic-intro-seen-v2` record is retained for compatibility but never prevents playback. Saved designs, visitor sessions and reward points are preserved. Hidden browser tabs pause the film and resume on return. History also contains an explicit replay button. Playback immediately attempts the original audio, unmuted. If audible autoplay is rejected, it immediately retries muted on the same video element without resetting the clock or changing the source. The first permitted trusted click, tap or keypress restores sound synchronously without interrupting playback. Synthetic events cannot unlock sound. Manual mute cancels automatic sound restoration; mute/unmute, pause, language selection, subtitles and skipping retain their existing behavior. There is no central start button. The dedicated local presentation launcher (`scripts/open-local-browser.ps1`) permits audible autoplay only in its separate browser profile; this does not change personal browser settings or visitor autoplay policies. Controls sit beside the subtitles at the bottom, using accessible icon buttons on compact screens. Playback uses English subtitles for Arabic/English website languages and matching subtitles for all other website languages; sound, subtitles, pause/play, language switching and skipping are user-controlled. Escape also closes the film. Closing fades out, stops playback and restores the underlying page; an initial visit reveals the homepage, while a History replay returns to History. Existing product deep links are retained.

To replay the welcome experience, reload the page. No browser storage needs to be cleared.

The local model and transcription dependencies are isolated under `.tools/` and are not imported by the website or backend. Raw transcription evidence is `.tools/intro-transcribe.json`.

## Language switching and verification

`src/introSubtitles.ts` preserves all 12 original tracks. Its shared `getIntroSubtitleLanguage` policy selects English for Arabic and English website languages, and selects the matching track for every other supported language. The Arabic translation remains available in the assets without changing its text or timing. The web player changes the associated WebVTT track metadata while the shared VTT-derived overlay selects captions directly from the current playhead and website language. Native playback uses the same cue lookup and clock. This avoids a stale previous-language caption while a new track downloads, including when paused. Caption text bypasses general UI translation. Switching language preserves playback position, playing/paused state, subtitle visibility, mute setting, and the original video source. Caption direction follows the selected subtitle track, so English captions remain LTR within the Arabic interface.

The Our Story replay uses this same player. An independently configured company-video URL may have different narration and is not assigned these captions automatically.

`npm run test:subtitles` verifies all language registrations, 432 cue-boundary checks, VTT/JSON agreement, preserved Turkish/Japanese/Finnish copy, silent gaps, and the original MP4 hash. `npm run test:subtitles-browser` checks all 144 cues, paused/playing language changes, subtitle visibility, track loading, original audio state, mobile layouts and replay using an isolated local API/database. Set `SUBTITLE_QA_PRODUCTION=1` to test a local production export; this does not deploy it.

For a faster export smoke check, `SUBTITLE_QA_PRODUCTION=1 SUBTITLE_QA_SMOKE=1` samples three cues per language, still verifies every WebVTT asset and all language-switching controls, and retains the full cue-boundary validation in `npm run test:subtitles`. In PowerShell, set these as process environment variables before running the browser script.
