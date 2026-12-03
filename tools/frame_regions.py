#!/usr/bin/env python3
"""WHAT IS WHERE in a talking-head video, every 0.2 s: face, hands, pointing, screens (text/UI footage), free space.
Andrew (Dec 3): "you missed where I pointed at stuff" / "you covered important screen stuff up with text". The edit engine
(src/video/families/engine.tsx) and the platform planner read regions.json so graphics land where he points, never cover
screen footage, and captions/panels never sit on a gesturing hand.

  python3 tools/frame_regions.py clean.mp4 regions.json [--step 0.2] [--no-ocr] [--models DIR]

Needs opencv-python, numpy, mediapipe (Tasks API: models download once from storage.googleapis.com into --models,
default $FRAME_REGIONS_MODELS or ~/.cache/frame_regions), rapidocr-onnxruntime (optional, --no-ocr = edge density only).
All boxes are [x, y, w, h] in the video's own pixels (same space as the footage frames). Format: see FORMAT below.
"""
FORMAT = """
{ "version": 1, "w": 1080, "h": 1920, "fps": 30, "step": 0.2, "dur": 30.37,
  "frames": [ { "t": 0.0,
                "face":  {"box": [x,y,w,h], "eyes": [x,y]} | null,
                "hands": [ {"box": [x,y,w,h], "tip": [x,y], "wrist": [x,y], "gesture": "point|open|fist|thumb|other", "dir": [dx,dy]} ],
                "held":  [ {"box": [x,y,w,h], "label": "laptop|cell phone|tv|monitor", "score": 0.0} ],
                "text":  0.0,          # share of the frame covered by OCR text boxes (0..1)
                "edges": 0.0 } ],      # edge density 0..1
  "points":  [ {"t": 1.2, "a": 1.2, "b": 1.8, "from": [x,y], "dir": [dx,dy], "target": [x,y], "on": "space|edge|screen"} ],
  "screens": [ {"a": 2.6, "b": 7.0, "box": [x,y,w,h], "kind": "full|held"} ],
  "free":    [ {"a": 0.0, "b": 1.0, "box": [x,y,w,h]} ] }
"""
import argparse, json, math, os, sys, urllib.request
os.environ.setdefault('GLOG_minloglevel', '2'); os.environ.setdefault('TF_CPP_MIN_LOG_LEVEL', '2')
import numpy as np
import cv2

MODELS = {
    'hand': 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task',
    'face': 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/latest/blaze_face_short_range.tflite',
    'obj': 'https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float16/latest/efficientdet_lite0.tflite',
}
SCREEN_LABELS = {'laptop', 'cell phone', 'tv', 'monitor', 'remote'}


def model(name, d):
    os.makedirs(d, exist_ok=True); p = os.path.join(d, MODELS[name].split('/')[-1])
    if not os.path.exists(p) or os.path.getsize(p) < 1000:
        urllib.request.urlretrieve(MODELS[name], p + '.part'); os.replace(p + '.part', p)
    return p


def detectors(d):
    import mediapipe as mp
    from mediapipe.tasks.python import BaseOptions, vision
    img = vision.RunningMode.IMAGE
    hand = vision.HandLandmarker.create_from_options(vision.HandLandmarkerOptions(base_options=BaseOptions(model_asset_path=model('hand', d)), num_hands=2, running_mode=img, min_hand_detection_confidence=0.4))
    face = vision.FaceDetector.create_from_options(vision.FaceDetectorOptions(base_options=BaseOptions(model_asset_path=model('face', d)), running_mode=img, min_detection_confidence=0.5))
    obj = vision.ObjectDetector.create_from_options(vision.ObjectDetectorOptions(base_options=BaseOptions(model_asset_path=model('obj', d)), running_mode=img, score_threshold=0.35, max_results=6))
    return mp, hand, face, obj


def gesture(lm):
    """Hand landmarks (21 x [x,y] px) -> gesture + pointing direction. Pointing = index straight and long, others curled."""
    P = np.array(lm); wrist = P[0]; palm = np.linalg.norm(P[9] - wrist) + 1e-6
    def straight(a, b, c):
        u, v = P[b] - P[a], P[c] - P[b]; return float(np.dot(u, v) / (np.linalg.norm(u) * np.linalg.norm(v) + 1e-6))
    def curled(tip, pip): return np.linalg.norm(P[tip] - wrist) < np.linalg.norm(P[pip] - wrist) * 1.08
    idx_ext = straight(5, 6, 8) > 0.75 and np.linalg.norm(P[8] - P[5]) > 0.55 * palm
    others = [curled(12, 10), curled(16, 14), curled(20, 18)]
    d = P[8] - P[5]; d = d / (np.linalg.norm(d) + 1e-6)
    if idx_ext and sum(others) >= 2: return 'point', d
    thumb_ext = np.linalg.norm(P[4] - P[2]) > 0.6 * palm and straight(2, 3, 4) > 0.7
    if thumb_ext and not idx_ext and sum(others) >= 2: return 'thumb', (P[4] - P[2]) / (np.linalg.norm(P[4] - P[2]) + 1e-6)
    if sum(others) == 3 and not idx_ext: return 'fist', d
    if not any(others) and idx_ext: return 'open', d
    return 'other', d


def box_of(pts, pad=0.0):
    P = np.array(pts); x0, y0 = P.min(0); x1, y1 = P.max(0); w, h = x1 - x0, y1 - y0
    return [float(x0 - pad * w), float(y0 - pad * h), float(w * (1 + 2 * pad)), float(h * (1 + 2 * pad))]


def inside(p, b, m=0): return b[0] - m <= p[0] <= b[0] + b[2] + m and b[1] - m <= p[1] <= b[1] + b[3] + m


def ray_target(tip, d, W, H, blockers, screens):
    """Walk from the fingertip along d: first point >= 0.1·W away with ~0.14·W clear around it (open space), a screen it hits,
    or the frame edge (60 px in)."""
    step, clear = 12, 0.14 * W; p = np.array(tip, float); far = 0
    while 0 <= p[0] <= W and 0 <= p[1] <= H:
        p = p + d * step; far += step
        for s in screens:
            if inside(p, s): return [float(p[0]), float(p[1])], 'screen'
        if far >= 0.1 * W and all(not inside(p, b, clear) for b in blockers) and clear <= p[0] <= W - clear and clear <= p[1] <= H - clear:
            return [float(p[0]), float(p[1])], 'space'
    p = np.clip(p, 60, [W - 60, H - 60]); return [float(p[0]), float(p[1])], 'edge'


def largest_rect(occ):
    """Largest all-False rectangle in a boolean grid (histogram method) -> (r0, c0, rows, cols)."""
    R, Cn = occ.shape; h = np.zeros(Cn, int); best = (0, 0, 0, 0, 0)
    for r in range(R):
        h = np.where(occ[r], 0, h + 1); st = []
        for c in range(Cn + 1):
            cur = h[c] if c < Cn else 0; start = c
            while st and st[-1][1] >= cur:
                s, hh = st.pop(); area = hh * (c - s)
                if area > best[0]: best = (area, r - hh + 1, s, hh, c - s)
                start = s
            st.append((start, cur))
    return best[1:]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('video'); ap.add_argument('out'); ap.add_argument('--step', type=float, default=0.2)
    ap.add_argument('--no-ocr', action='store_true'); ap.add_argument('--models', default=os.environ.get('FRAME_REGIONS_MODELS', os.path.expanduser('~/.cache/frame_regions')))
    ap.add_argument('--min-point', type=float, default=0.3, help='seconds a point must be held')
    a = ap.parse_args()
    mp, hand, face, obj = detectors(a.models)
    ocr = None
    if not a.no_ocr:
        try:
            from rapidocr_onnxruntime import RapidOCR; ocr = RapidOCR()
        except Exception as e: print('no OCR (edge density only):', e, file=sys.stderr)
    cap = cv2.VideoCapture(a.video); fps = cap.get(cv2.CAP_PROP_FPS) or 30; N = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    W, H = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)), int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT)); every = max(1, round(a.step * fps))
    k = 540 / W  # detection scale
    frames = []; i = 0
    while True:
        ok, im = cap.read()
        if not ok: break
        if i % every: i += 1; continue
        t = round(i / fps, 3); i += 1
        small = cv2.resize(im, (540, round(H * k))); rgb = cv2.cvtColor(small, cv2.COLOR_BGR2RGB)
        mim = mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(rgb))
        fr = {'t': t, 'face': None, 'hands': [], 'held': [], 'text': 0.0, 'edges': 0.0}
        fd = face.detect(mim).detections
        if fd:
            d = max(fd, key=lambda d: d.bounding_box.width * d.bounding_box.height); bb = d.bounding_box
            if bb.width / k > 0.06 * W:
                kp = d.keypoints; eyes = [((kp[0].x + kp[1].x) / 2) * W, ((kp[0].y + kp[1].y) / 2) * H] if len(kp) >= 2 else [(bb.origin_x + bb.width / 2) / k, (bb.origin_y + bb.height * 0.4) / k]
                # blaze boxes stop at the brow/chin; grow to the whole head (hat, chin)
                bx = [bb.origin_x / k, bb.origin_y / k, bb.width / k, bb.height / k]
                fr['face'] = {'box': [round(bx[0] - 0.08 * bx[2]), round(bx[1] - 0.35 * bx[3]), round(bx[2] * 1.16), round(bx[3] * 1.55)], 'eyes': [round(eyes[0]), round(eyes[1])]}
        hr = hand.detect(mim)
        for lms in hr.hand_landmarks:
            pts = [[p.x * W, p.y * H] for p in lms]; g, d = gesture(pts)
            fr['hands'].append({'box': [round(v) for v in box_of(pts, 0.12)], 'tip': [round(pts[8][0]), round(pts[8][1])], 'wrist': [round(pts[0][0]), round(pts[0][1])], 'gesture': g, 'dir': [round(float(d[0]), 3), round(float(d[1]), 3)]})
        for det in obj.detect(mim).detections:
            c = det.categories[0]
            if c.category_name in SCREEN_LABELS and c.category_name != 'remote':
                bb = det.bounding_box; fr['held'].append({'box': [round(bb.origin_x / k), round(bb.origin_y / k), round(bb.width / k), round(bb.height / k)], 'label': c.category_name, 'score': round(c.score, 2)})
        g = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY); e = cv2.Canny(g, 80, 200); fr['edges'] = round(float((e > 0).mean()), 4)
        if ocr is not None and (fr['face'] is None or fr['held'] or len(frames) % 5 == 0):
            res, _ = ocr(small)
            if res:
                area = 0.0; boxes = []
                for poly, txt, sc in res:
                    if float(sc) < 0.5 or len(str(txt).strip()) < 2: continue
                    b = box_of([[p[0] / k, p[1] / k] for p in poly]); area += b[2] * b[3]; boxes.append(b)
                fr['text'] = round(min(1.0, area / (W * H)), 4); fr['_tb'] = boxes
        frames.append(fr)
        if len(frames) % 25 == 0: print(f'{t:.1f}s / {N / fps:.1f}s', file=sys.stderr)
    dur = round(N / fps, 3)

    # ---- screens: full (no face + text/UI-dense) and held (a device box in a face shot), merged into spans
    def is_full(f): return f['face'] is None and (f['text'] > 0.035 or f['edges'] > 0.09)
    spans = []
    for kind in ('full', 'held'):
        cur = None
        for f in frames:
            on = is_full(f) if kind == 'full' else (f['face'] is not None and any(h['score'] >= 0.45 for h in f['held']))
            if on:
                if kind == 'full':
                    tb = f.get('_tb') or []; bx = box_of([[b[0], b[1]] for b in tb] + [[b[0] + b[2], b[1] + b[3]] for b in tb]) if tb else [0, 0, W, H]
                else:
                    bx = max(f['held'], key=lambda h: h['score'])['box']
                if cur and f['t'] - cur['last'] <= 1.0:
                    x0, y0 = min(cur['box'][0], bx[0]), min(cur['box'][1], bx[1]); x1, y1 = max(cur['box'][0] + cur['box'][2], bx[0] + bx[2]), max(cur['box'][1] + cur['box'][3], bx[1] + bx[3])
                    cur.update(box=[x0, y0, x1 - x0, y1 - y0], last=f['t'])
                else:
                    if cur: spans.append(cur)
                    cur = {'kind': kind, 'a': f['t'], 'last': f['t'], 'box': bx}
        if cur: spans.append(cur)
    # exact edges of full-screen spans: step frame by frame across each boundary until the face shows up
    def has_face(fi):
        cap.set(cv2.CAP_PROP_POS_FRAMES, fi); ok, im = cap.read()
        if not ok: return False
        sm = cv2.cvtColor(cv2.resize(im, (540, round(H * k))), cv2.COLOR_BGR2RGB)
        return any(d.bounding_box.width / k > 0.06 * W for d in face.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(sm))).detections)
    for s in spans:
        if s['kind'] != 'full': continue
        f0 = round(s['a'] * fps)
        while f0 > 0 and not has_face(f0 - 1) and f0 > round((s['a'] - a.step) * fps): f0 -= 1
        s['a'] = f0 / fps
        f1 = round(s['last'] * fps)
        while f1 + 1 < N and not has_face(f1 + 1) and f1 < round((s['last'] + a.step) * fps): f1 += 1
        s['last'] = (f1 + 1) / fps - a.step
    screens = []
    for s in spans:
        b = s['last'] + a.step
        if b - s['a'] < 0.6: continue
        bx = s['box'] if s['kind'] == 'held' else [0, 0, W, H] if s['box'][2] * s['box'][3] > 0.5 * W * H else s['box']
        screens.append({'a': round(s['a'], 2), 'b': round(min(dur, b), 2), 'box': [round(max(0, v)) for v in bx], 'kind': s['kind']})
    screens.sort(key=lambda s: s['a'])
    def screens_at(t): return [s['box'] for s in screens if s['a'] <= t < s['b']]

    # ---- pointing events: a point held >= min-point with a steady direction
    points = []; run = []
    def flush():
        if run and run[-1]['t'] - run[0]['t'] + a.step >= a.min_point:
            tip = np.mean([r['tip'] for r in run], 0); d = np.mean([r['dir'] for r in run], 0); d = d / (np.linalg.norm(d) + 1e-6)
            f0 = run[len(run) // 2]['f']; block = ([f0['face']['box']] if f0['face'] else []) + [h['box'] for h in f0['hands']]
            tgt, on = ray_target(tip, d, W, H, block, screens_at(run[0]['t']))
            points.append({'t': run[0]['t'], 'a': run[0]['t'], 'b': round(run[-1]['t'] + a.step, 2), 'from': [round(float(tip[0])), round(float(tip[1]))], 'dir': [round(float(d[0]), 3), round(float(d[1]), 3)], 'target': [round(tgt[0]), round(tgt[1])], 'on': on})
    for f in frames:
        ps = [h for h in f['hands'] if h['gesture'] == 'point']
        if ps:
            h = ps[0]; r = {'t': f['t'], 'tip': h['tip'], 'dir': h['dir'], 'f': f}
            moved = run and np.linalg.norm(np.array(h['tip']) - np.array(run[-1]['tip'])) > 0.1 * W
            if run and (f['t'] - run[-1]['t'] > a.step * 1.6 or np.dot(run[-1]['dir'], h['dir']) < 0.82 or moved): flush(); run = []
            run.append(r)
        else:
            flush(); run = []
    flush()

    # ---- free space per 1 s window: largest rectangle clear of face, hands and screens (inside the IG-safe band)
    cell = 40; GW, GH = math.ceil(W / cell), math.ceil(H / cell); free = []
    for w0 in np.arange(0, dur, 1.0):
        occ = np.zeros((GH, GW), bool); occ[: int(0.08 * H / cell)] = True; occ[int(0.82 * H / cell):] = True
        for f in frames:
            if not (w0 <= f['t'] < w0 + 1.0): continue
            bs = ([f['face']['box']] if f['face'] else []) + [h['box'] for h in f['hands']] + screens_at(f['t'])
            for b in bs:
                c0, r0 = max(0, int((b[0] - 20) // cell)), max(0, int((b[1] - 20) // cell)); c1, r1 = min(GW, int((b[0] + b[2] + 20) // cell) + 1), min(GH, int((b[1] + b[3] + 20) // cell) + 1)
                occ[r0:r1, c0:c1] = True
        r, c, rh, cw = largest_rect(occ)
        if rh * cw > 0: free.append({'a': round(float(w0), 2), 'b': round(float(min(dur, w0 + 1.0)), 2), 'box': [c * cell, r * cell, min(W - c * cell, cw * cell), min(H - r * cell, rh * cell)]})

    for d in (hand, face, obj):
        try: d.close()
        except Exception: pass
    for f in frames: f.pop('_tb', None)
    out = {'version': 1, 'w': W, 'h': H, 'fps': round(fps, 3), 'step': a.step, 'dur': dur, 'frames': frames, 'points': points, 'screens': screens, 'free': free}
    json.dump(out, open(a.out, 'w'), separators=(',', ':'), default=lambda o: o.item() if hasattr(o, 'item') else str(o))
    print(json.dumps({'frames': len(frames), 'points': points, 'screens': screens}, indent=None))


if __name__ == '__main__':
    main()
