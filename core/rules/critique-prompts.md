# Critique prompts (the lab loop)

Run after every render. Paste verbatim; log verbatim in LOG.md under "Follow-up N".

## 1. Look at it
```
python -m studio piece preview pieces/<name> --fmt sq --scale 0.5 --workers 6 --tag r<k>
python -m studio piece lab sheet  pieces/<name>/out/sq_r<k>            # every 12th frame, 4x3 pages
python -m studio piece lab stills pieces/<name>/out/sq_r<k>            # META.stills
python -m studio piece lab onion  pieces/<name>/out/sq_r<k> A B --step 4
python -m studio piece probe pieces/<name> && python -m studio piece lab speed pieces/<name>
```

## 2. Senior motion designer review
```
You are a senior motion designer reviewing frames, not code. Look at the contact sheets, the onion skin and the
speed graph. Write exactly ten notes, highest impact first. Every note names a frame or a frame range, says what is
wrong in visual terms, and (if you can) says which number causes it. No praise-only notes unless the thing must be
protected ("Keep."). Check the BANNED list and add anything new you see to it.
Then: apply the top 5 only. Change numbers, not the idea. Re-render and show me the same views.
```
Run 2-4 rounds. Stop when the top notes are "Keep" or are below what a viewer on a phone would notice.

## 3. Numeric audit
```
Run window.audit(). For every line where planned != actual, fix the timing so the actual frame is the planned
frame. Do not move the plan. Re-run until everything passes.
```

## 4. When a fix does not hold
```
The fix at frame <f> did not hold. Render frames <f-1> and <f+1> as PNGs, put them side by side and list every
difference you can see. Find the line of code that causes it, fix only that line, then render both frames again.
```
(`python -m studio piece lab pair pieces/<name>/out/sq_r<k> <f-1> <f+1>`)

## 5. Sound pass
```
Every hit lands exactly 1 frame after its visual event, first waveform peak on frame+1 (cosine start).
Hits 3-6 dB over the bed, K-weighted. Report phone-band (200 Hz-6 kHz) share per hit; anything under 0.25 gets a
mid-band component. -14 LUFS integrated, limit so the decoded AAC stays under -1 dBTP. Verify on the decoded MP4.
```

## 6. Narrated episodes (canvas styles)
Same loop, different views: `python -m studio preview episodes/<slug> --at 24` (contact sheet with times) and
`--at 12.0,12.2,12.4` for a close look. Frame number = seconds x 30. Write ten notes naming the second/frame and the
scene id, apply the top 5 in `scenes.js` (numbers, not ideas), preview again. 1-3 rounds for a daily Short; log the
notes in `episodes/<slug>/LOG.md` when the episode is a reference piece.

## 7. Automated checkpoint critique (bounded)
`python -m studio critique <episode|piece> [--at t1,t2,..]` renders the checkpoint stills (default 6 evenly spaced)
into `critique/pass<N>/sheet.png`. Look at it, score 1-10 (8 = would post as is) and list defects most important
first; record with `--score N --defect ".." --defect ".."`. Below 8: fix ONLY the top two, re-render, run critique
again. At most two passes; a defect that comes back is a circuit-breaker stop (use #4). Everything lands in
`critique/LOG.md`. Use it after the manual rounds for pieces, and as the only round for daily Shorts.

## 8. Corrections in four fields (independent review)
Run the review as a separate pass that only sees the frames (a fresh session / a sub-agent with the sheet, not the
code), and limit it to **5 frame-specific corrections**. Each correction has four fields:
```
[info|timing|detail] <location: global frame f212 / f210-215, or scene-local s3+f12 — always say which>
| <observed defect, in visual terms, with the number that causes it>
| <the ONE change (one number / one line)>
| <what stays fixed (so the fix does not move other things)>
```
Fix order: **missing information / unreadable text first, then timing, then detail.** After a fix, re-render the
affected stills AND a `--range` clip across the nearest scene boundary. Record with
`python -m studio critique <target> --score N --correction "..." [--correction ...]` (max 5; the tool sorts them
in fix order, fixes the top two below 8, and logs all four fields).
