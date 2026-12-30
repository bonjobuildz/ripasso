# Adds a caption above each raw capture and writes App Store-sized PNGs (RGB, no alpha).
# python3 scripts/frame.py <inter-600.woff> <raw dir> <out dir>
import sys, os
from PIL import Image, ImageDraw, ImageFont
font, raw, out = sys.argv[1:4]
os.makedirs(out, exist_ok=True)
SIZES = {'6.9': (1320, 2868), '6.3': (1206, 2622)}
CAPTIONS = {
  '1-card': 'Italian that sticks',
  '2-reveal': 'Every review, scheduled for you',
  '3-dashboard': 'See what to practise next',
  '4-help': 'Short grammar notes for every section',
  '5-done': 'A few minutes a day. Works offline.',
}
BG = (10, 12, 11); BONE = (232, 228, 217); MUTED = (163, 171, 161)
for fn in sorted(os.listdir(raw)):
    if not fn.endswith('.png'): continue
    size, key = fn[:3], fn[4:-4]
    W, H = SIZES[size]
    canvas = Image.new('RGB', (W, H), BG)
    d = ImageDraw.Draw(canvas)
    f = ImageFont.truetype(font, int(W * 0.062))
    words, lines, cur = CAPTIONS[key].split(), [], ''
    for wd in words:
        t = (cur + ' ' + wd).strip()
        if d.textlength(t, font=f) > W * 0.84 and cur: lines.append(cur); cur = wd
        else: cur = t
    lines.append(cur)
    y = int(H * 0.055)
    for ln in lines:
        tw = d.textlength(ln, font=f)
        d.text(((W - tw) / 2, y), ln, font=f, fill=BONE)
        y += int(W * 0.08)
    shot = Image.open(os.path.join(raw, fn)).convert('RGB')
    top = int(H * 0.055) + int(W * 0.08) * 2 + int(H * 0.03)
    scale = min((W * 0.86) / shot.width, (H - top - H * 0.03) / shot.height)
    sw, sh = int(shot.width * scale), int(shot.height * scale)
    shot = shot.resize((sw, sh), Image.LANCZOS)
    mask = Image.new('L', (sw, sh), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, sw - 1, sh - 1], radius=int(sw * 0.06), fill=255)
    x = (W - sw) // 2
    ImageDraw.Draw(canvas).rounded_rectangle([x - 3, top - 3, x + sw + 2, top + sh + 2], radius=int(sw * 0.06) + 3, fill=(38, 46, 36))
    canvas.paste(shot, (x, top), mask)
    canvas.save(os.path.join(out, f'{size}-{key}.png'))
    print('wrote', size, key, canvas.size)
