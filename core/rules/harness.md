# Harness rules (how a job runs, not how it looks)

1. **Storyboard gate.** Before any scene code or render for a user-requested video: a storyboard (beats with times,
   one idea each, hero move, cue) is shown and approved. Routines whose saved instruction already fixes format, style
   and topic rules (daily news) are pre-approved; they still write the storyboard into scenes.js comments.
   Short pieces: 4-beat storyboard for 15 s (hook / build / turn / payoff), each beat with its start frame.
2. **Circuit breaker.** The same error (same message, same step) twice in a row → stop retrying that way; change the
   approach (smaller scope, different tool) or report. Never a third identical attempt. Applies to renders, API calls,
   uploads and critique (`python -m studio critique` stops when a defect repeats).
3. **Fencing.** sources (`facts.md`, verbatim quotes, data.csv) → drafts (`episodes/*/out`, `pieces/*/out`, any
   preview) → published (`out/upload-result.json`, written only by `upload`). Drafts never overwrite sources; a
   published video is never edited or re-uploaded in place — a new cut is a new upload with the user's OK.
4. **Structured state.** Plans and state live in JSON/JS (episode.json, PLAN, META, critique/state.json), not prose.
   Prose goes in LOG.md.
5. **Acceptance (all must hold before showing a video):** the MP4 exists; ffprobe duration = planned duration (±0.25 s
   narrated, exact frame count for pieces); QA passes (-14 LUFS, TP, codec, faststart); first frame shows the hook and
   the last frame fades (narrated) or the last→first frame seam passes (loops, `piece qa`); critique ended in ACCEPT or
   STOP with the weak spots written down; copy fit PASS when the job has layout.json; cue table checked.
6. **Staged review** (templates/brief/BRIEF.md): three direction stills (opening, product result, closing) → build
   the FIRST stage only → named stills (e.g. 0, 18, 42, 60, 119) + a moving `--range` preview of that stage →
   **wait for approval** → later stages one at a time with their listed check frames → boundary clips. Never build
   all stages before the first one is approved on a user job.
