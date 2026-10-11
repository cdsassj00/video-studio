# examples/clip-classic — Reagan, White House Correspondents' Dinner (1988-04-21)

Config only (no media). Uploaded PRIVATE on 2026-10-11 as `reagan_selfroast_short_v2.mp4`; `clip build` reproduces
it byte for byte (md5 ec5432df2f53cef31299089a408bb3c0, 28.3 s, -14.0 LUFS, TP -1.9). Made before the
closing-takeaway rule, so `closing.skip` is set: add a `closing{}` before publishing a new cut. The description here
gained the question line and the cut note (metadata only; the video is unchanged).

Source: Wikimedia Commons (PD-USGov-POTUS) — `curl -L -o examples/clip-classic/media/reagan88.webm "<source.fetch.url>"`
(52 MB). The Reagan Library (NARA) YouTube copy eILfmIZcfao is CC BY by the owner (second basis), but YouTube
downloads are blocked on the box.

Flagged by `clip cut`: "Mike Deaver, in his book" — medium.en put "Mike Devers" 2 s early (94.5 s); Scribe heard it
at 96.4 s. The subtitle is right.
