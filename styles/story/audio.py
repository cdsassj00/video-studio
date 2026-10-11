"""Sound bed from beat markers in shots.json -> build/mix.wav (narration + synthesized SFX/music).

shots.json "sound": {"seed": 7, "events": [ ... ]}
  Beds (span shots):  {"kind": "room", "from": 1, "to": 2}       -> start of shot 1 .. end of shot 2
  One-shots:          {"kind": "boom", "at": 5, "offset": 0.05}  -> shot 5 start + 0.05s
  Absolute times also work: {"kind": "bell", "time": 12.3} / {"kind": "drone", "start": 3, "end": 9}
  Every event takes optional "gain" (1.0 = default level).
Bed kinds : room, traffic, birds, rain, wind, hum, buzz, ticks, heartbeat, siren, drone, sad_pad, cold_pad,
            tension_pad, piano, ending
Hit kinds : clicks, crinkle, shimmer, bell, boom, thud, pluck_question, reveal, chime, whoosh
With no "sound" block an automatic plan is used (room -> drone -> question pluck -> reveal -> sad pad -> ending).
"""
import subprocess, wave
import numpy as np
from .sfx import Synth, SR, nf, lp, bp

BEDS = {"room", "traffic", "birds", "rain", "wind", "hum", "buzz", "ticks", "heartbeat", "siren", "drone",
        "sad_pad", "cold_pad", "tension_pad", "piano", "ending"}


def auto_plan(shots):
    ids = [s["id"] for s in shots]; n = len(ids)
    rev = next((s["id"] for s in shots if s.get("reveal")), ids[max(1, int(n * 0.68)) - 1])
    q = next((s["id"] for s in shots if s["line"].strip().endswith("?") and s["id"] > 1), None)
    ev = [{"kind": "room", "from": 1, "to": min(2, n)},
          {"kind": "shimmer", "at": 1, "offset": 1.0},
          {"kind": "drone", "from": min(3, n), "to": max(min(3, n), rev - 1)},
          {"kind": "heartbeat", "from": min(3, n), "to": max(min(3, n), min(rev - 1, 5))},
          {"kind": "reveal", "at": rev},
          {"kind": "piano", "from": rev, "to": max(rev, n - 2)},
          {"kind": "sad_pad", "from": max(rev + 1, n - 2), "to": max(rev + 1, n - 1)},
          {"kind": "ending", "from": max(1, n - 1), "to": n},
          {"kind": "chime", "at": n, "offset": 0.05}]
    if q:
        ev.append({"kind": "pluck_question", "at": q})
    return {"seed": 1, "events": ev}


def make_mix(ep, default_plan=None):
    ep.ensure_dirs()
    data = ep.json("shots.json"); shots = data["shots"]
    SH = {s["id"]: s for s in shots}
    total = ep.total()
    plan = data.get("sound") or {}
    if not plan.get("events"):
        plan = (default_plan or auto_plan)(shots); print("sound: auto plan (add a 'sound' block to shots.json to design your own)")
    sy = Synth(total, plan.get("seed", 1))
    t, rng = sy.t, sy.rng

    def at(e):
        if "time" in e:
            return float(e["time"])
        return SH[e["at"]]["start"] + float(e.get("offset", 0))

    def span(e):
        a = float(e["start"]) if "start" in e else SH[e["from"]]["start"]
        b = float(e["end"]) if "end" in e else (SH[e["to"]]["end"] if e.get("to") != shots[-1]["id"] else total)
        return a, min(b, total)

    for e in plan["events"]:
        k = e["kind"]; g = float(e.get("gain", 1.0))
        if k in BEDS:
            a, b = span(e)
            if b <= a:
                continue
            if k == "room":
                sy.bed(lp(sy.noise(sy.N), 0.03) * 1.2 * sy.win(a, b, 0.2, 0.4), 0.3 * g)
            elif k == "traffic":
                sy.bed(lp(sy.noise(sy.N), 0.01) * 2 * sy.win(a, b, 0.4, 0.6), 0.15 * g)
            elif k == "wind":
                w = bp(sy.noise(sy.N), 200, 1200) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.15 * t))
                sy.bed(w * sy.win(a, b, 0.8, 0.8), 0.12 * g)
            elif k == "rain":
                sy.bed(bp(sy.noise(sy.N), 1500, 9000) * sy.win(a, b, 0.5, 0.5), 0.08 * g)
            elif k == "birds":
                for c in np.sort(rng.uniform(a, b, max(2, int((b - a) * 1.5)))):
                    n, tt = sy.seg(0.12); f0 = rng.uniform(2800, 4200)
                    s = np.sin(2 * np.pi * np.cumsum(f0 * (1 + 0.25 * np.sin(2 * np.pi * 18 * tt))) / SR) * np.sin(np.pi * tt / tt[-1]) * 0.04
                    sy.add(sy.st, c, s * g, rng.uniform(-.6, .6))
            elif k == "hum":
                sy.bed((0.08 * np.sin(2 * np.pi * 60 * t) + 0.04 * np.sin(2 * np.pi * 180 * t)) * sy.win(a, b, 0.3, 0.3), g)
            elif k == "buzz":
                sy.bed(sum(np.sin(2 * np.pi * 120 * j * t) / j for j in range(1, 7)) * sy.win(a, b, 0.2, 0.5), 0.035 * g)
            elif k == "ticks":
                for c in np.arange(a, b - 0.2, 0.5):
                    n, tt = sy.seg(0.03); sy.add(sy.st, c, bp(sy.noise(n), 3000, 8000) * np.exp(-tt / 0.003) * 0.10 * g, 0.5)
            elif k == "heartbeat":
                for c in np.arange(a + 0.2, b - 0.3, 0.85):
                    for d, gg in [(0, 1), (0.18, 0.6)]:
                        n, tt = sy.seg(0.25)
                        sy.add(sy.hits, c + d, np.sin(2 * np.pi * (55 + 25 * np.exp(-tt / 0.03)) * tt) * np.exp(-tt / 0.08) * 0.35 * gg * g)
            elif k == "siren":
                sir = np.sin(2 * np.pi * np.cumsum(750 + 250 * np.sin(2 * np.pi * 0.9 * t)) / SR) * sy.win(a, b, 0.3, 0.8)
                sy.st += np.stack([sir * 0.6, sir * 0.9], 1) * 0.10 * g
            elif k == "drone":
                sy.bed(sy.drone([(38, 1), (45, .5), (50, .3)], a, b, 0.08), g)
            elif k == "tension_pad":
                sy.bed(sy.chordpad([40, 46, 51, 55], a, b, 0.026), g)
            elif k == "sad_pad":
                sy.bed(sy.chordpad([45, 52, 57, 60], a, b, 0.028), g)
            elif k == "cold_pad":
                sy.bed(sy.chordpad([50, 57, 62, 65], a, b, 0.03), g)
            elif k == "piano":
                c, j, seq = a + 0.3, 0, e.get("notes", [57, 64, 60, 64])
                while c < b - 0.1:
                    sy.add(sy.st, c, sy.piano(nf(seq[j % len(seq)]), 1.2, 0.10 * g), 0.2 * np.sin(j)); c += 0.42; j += 1
            elif k == "ending":
                syn = np.zeros(sy.N)
                for m, gg in [(41, 1), (48, .6), (53, .45), (57, .3), (60, .2)]:
                    for det in (-0.1, 0.1):
                        f = nf(m) * 2 ** (det / 12); ph = (t * f) % 1.0; syn += gg * (2 * ph - 1) * 0.5
                syn = lp(lp(syn, 0.03), 0.03) * 0.30 * sy.win(a - 0.3, total, 1.0, 1.0) * g
                sy.st += np.stack([syn * 0.95, syn * 1.05], 1)
                mel = e.get("melody", [(77, 1), (76, 1), (72, 2), (74, 1), (72, 1), (69, 2), (77, 1), (79, 1), (81, 3)])
                sy.st += sy.musicbox(a + 0.3, [tuple(x) for x in mel]) * g
            continue
        c = at(e)
        if k == "clicks":
            for x in np.arange(c, c + float(e.get("dur", 0.8)), 0.11):
                n, tt = sy.seg(0.03); sy.add(sy.hits, x, bp(sy.noise(n), 2500, 9000) * np.exp(-tt / 0.004) * 0.35 * g, 0.15)
        elif k == "crinkle":
            n, tt = sy.seg(0.9)
            s = bp(sy.noise(n), 3000, 11000) * (rng.random(n) < 0.03) * np.sin(np.pi * tt / tt[-1]) * 1.2
            sy.add(sy.hits, c, s * 0.4 * g, -0.1)
        elif k == "shimmer":
            sy.add(sy.hits, c, sy.bell(nf(e.get("note", 88)), 0.05 * g, 1.5), 0.2)
        elif k == "bell":
            sy.add(sy.hits, c, sy.bell(nf(e.get("note", 76)), 0.12 * g, 2.5), 0.0)
            sy.keep.append((c, 1.0, 0.9))
        elif k == "boom":
            sy.add(sy.hits, c, sy.boom(0.55 * g, e.get("bell")), 0); sy.keep.append((c, 1.0, 0.9))
        elif k == "thud":
            n, tt = sy.seg(0.12)
            sy.add(sy.hits, c, (np.sin(2 * np.pi * 900 * tt) * np.exp(-tt / 0.03) * 0.12 + bp(sy.noise(n), 1000, 5000) * np.exp(-tt / 0.02) * 0.2) * g, 0.2)
        elif k == "whoosh":
            n, tt = sy.seg(0.6); x = tt / tt[-1]
            sy.add(sy.hits, c - 0.3, bp(sy.noise(n), 600, 6000) * np.sin(np.pi * x) ** 2 * 0.25 * g, 0)
        elif k == "pluck_question":
            for m, d in [(62, 0), (65, .28), (69, .56), (68, .84), (64, 1.12)]:
                sy.add(sy.st, c + 0.05 + d, sy.pluck(nf(m), 0.28 * g), 0.3 * np.sin(m))
        elif k == "reveal":   # riser -> short silence -> big hit; hit stays loud over the voice
            sy.add(sy.hits, c - 1.6, sy.riser(1.6, 0.35 * g), 0)
            sy.gates.append((c - 0.15, c + 0.05))
            sy.add(sy.hits, c + 0.05, sy.boom(0.75 * g, e.get("bell", 79)), 0)
            sy.keep.append((c + 0.05, 1.0, 1.0))
        elif k == "chime":
            for m, d in [(84, 0), (88, 0.08), (91, 0.16)]:
                sy.add(sy.hits, c + d, sy.bell(nf(m), 0.08 * g), 0.2 * (d * 10 - 1))
        else:
            print("  ! unknown sound kind:", k)
    sy.keep.append((0.3, 1.2, 0.8))
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(ep.p("narration.mp3")), "-f", "s16le", "-ac", "1",
                          "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    voice = np.frombuffer(raw, np.int16).astype(float) / 32768
    mix = sy.mix(voice)
    w = wave.open(str(ep.build / "mix.wav"), "wb")
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes()); w.close()
    print(f"build/mix.wav  {total}s  ({len(plan['events'])} sound events)")
