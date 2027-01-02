# Ronco do dorminhoco do cabaré: puxa o ar com a garganta tremendo, segura, e solta num sopro com assobio. Sintetizado. -> assets/voz/ronco.mp3
import numpy as np, subprocess, wave, os
from scipy.signal import butter, sosfilt, lfilter
SR = 44100; T = 4.2; n = int(T * SR); t = np.arange(n) / SR; R = np.random.default_rng(4); bp = lambda x, a, b, k=2: sosfilt(butter(k, [a, b], 'bandpass', fs=SR, output='sos'), x); ss = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
lento = lambda f, s: np.interp(t * f, np.arange(int(T * f) + 3), np.random.default_rng(s).uniform(-1, 1, int(T * f) + 3))
rn = R.normal(0, 1, n); f0 = 31 + 9 * ss(.0, .9, t) - 7 * ss(1.1, 1.6, t) + 2.5 * lento(9, 1); ph = np.cumsum(f0) / SR * 2 * np.pi; pulso = np.maximum(0, np.sin(ph)) ** 5 * (1 + .5 * lento(28, 2))
puxa = ss(.02, .25, t) * ss(1.75, 1.45, t) * (.75 + .35 * ss(.3, 1.2, t)); gar = pulso * (rn * .8 + 1.4)
o = (bp(gar, 90, 330) * 2.6 + bp(gar, 380, 800) * 1.9 + bp(gar, 1000, 1700) * .9 + bp(rn, 500, 2500) * .10) * puxa
o += bp(rn, 250, 700) * ss(1.72, 1.78, t) * ss(1.92, 1.82, t) * 1.2 # estalo da garganta
so = ss(2.15, 2.5, t) * ss(3.75, 3.0, t); fw = 1180 - 330 * ss(2.3, 3.6, t) + 25 * np.sin(2 * np.pi * 6 * t); o += (bp(rn, 300, 1500) * .28 + np.sin(np.cumsum(fw) / SR * 2 * np.pi) * .11 * ss(2.4, 2.8, t)) * so * (1 + .25 * np.sin(2 * np.pi * 17 * t))
o = np.tanh(o / np.percentile(np.abs(o), 99.7) * 1.3) * .8; f = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../assets/voz/ronco'); w = wave.open(f + '.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((o * 32000).astype('<i2').tobytes()); w.close(); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f + '.wav', '-b:a', '112k', f + '.mp3'], check=True); os.remove(f + '.wav')
