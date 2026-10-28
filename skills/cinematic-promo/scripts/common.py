import os, tempfile
def work():
    d = os.environ.get('CP_WORK') or os.path.join(tempfile.gettempdir(), 'cinematic-promo')
    os.makedirs(d, exist_ok=True); return d
def font(kind='black'):
    # Pretendard: CP_FONT_DIR, else video-core assets via VIDEO_CORE_RUNTIME, else system
    names = {'black': ['Pretendard-Black.otf', 'pblack.otf'], 'bold': ['Pretendard-Bold.otf', 'pb.otf']}[kind]
    dirs = [os.environ.get('CP_FONT_DIR', ''), os.path.join(os.environ.get('VIDEO_CORE_RUNTIME', ''), 'assets', 'fonts'),
            '/usr/share/fonts', os.path.expanduser('~/.fonts')]
    for d in dirs:
        if not d or not os.path.isdir(d): continue
        for root, _, fs in os.walk(d):
            for n in names:
                if n in fs: return os.path.join(root, n)
    raise SystemExit('Pretendard not found: set CP_FONT_DIR to a folder with Pretendard-Black.otf / Pretendard-Bold.otf')
