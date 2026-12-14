# Cinematic introduction

- Source supplied by the user: `C:\Users\boshr\Downloads\1214(1).mp4`.
- `nablus-story-original.mp4` is an unchanged copy: 1920 × 1080, 30 fps, 45.348 seconds, original AAC stereo audio.
- SHA-256 of both the supplied file and bundled copy: `8A0F8ACC00FBF79B973E207BCFC44F7C1F56CD605DD3D764C372564AD63260AE`.
- `poster.jpg` is a separate extracted preview; the original film was not cropped, trimmed, re-encoded, silenced, or watermarked by this implementation. Marks already present in the supplied film remain intact.
- `subtitles.en.vtt` contains the English translation of the Arabic narration, timed using local Whisper Small word timestamps. The English wording was translated from the Arabic transcription, correcting the speech model's literal English mistranslations of *craft*, *generations*, and the company name.
- `subtitles.en.json` is a generated mirror for native playback. After editing the VTT, run `node scripts/sync-intro-subtitles.cjs`; verify with `--check`.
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

The website displays the film on the first visit and sets `nablus-cinematic-intro-seen-v2=1` in localStorage only after the film finishes or the visitor deliberately skips it. The old v1 flag is ignored because it was set before anyone watched the film. Refreshing an unfinished intro or returning after a load failure retries the intro. Hidden browser tabs pause the film and resume on return. Subsequent visits after completion/skipping do not mount or download the intro player. History contains an explicit replay button, which never clears this flag. Playback starts muted, with English subtitles enabled; sound, subtitles, pause/play, language switching and skipping are user-controlled. Escape also closes the film. Closing fades out, stops playback and restores the underlying page; an initial visit reveals the homepage, while a History replay returns to History. Existing product deep links are retained.

To preview the first-visit experience again during development, remove **only** this intro key in the browser's localStorage and reload. Do not clear visitor, design or rewards data.

The local model and transcription dependencies are isolated under `.tools/` and are not imported by the website or backend. Raw transcription evidence is `.tools/intro-transcribe.json`.
