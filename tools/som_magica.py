# Sumiço do vendedor: sopro de fumaça grave que abre e evapora, com sininhos. Tudo sintetizado. -> assets/voz/vend_magica.mp3
import numpy as np, subprocess, wave, os
from scipy.signal import butter, sosfilt
SR = 44100; T = 3.4; n = int(T * SR); t = np.arange(n) / SR; R = np.random.default_rng(11); o = np.zeros(n)
bp = lambda x, a, b: sosfilt(butter(2, [a, b], 'bandpass', fs=SR, output='sos'), x); rn = R.normal(0, 1, n)
env = lambda a, d, s=0: np.where(t < s, 0, np.minimum(1, np.maximum(0, t - s) / a) * np.exp(-np.maximum(0, t - s - a) * d))
o += bp(rn, 70, 420) * env(.10, 2.6) * 1.5 + bp(rn, 400, 1800) * env(.22, 2.2) * .75 + bp(R.normal(0, 1, n), 2000, 7000) * env(.35, 1.7) * .26
o += np.sin(2 * np.pi * (48 * t + 40 * (1 - np.exp(-t * 16)) / 16)) * env(.01, 7) * 1.1
g = R.uniform(.5, 1, 90); g = np.interp(t * 22, np.arange(90), g); o *= .7 + .3 * g
for i, m in enumerate([86, 90, 93, 98, 102, 105, 110, 98, 105]): # sininhos subindo
    s = .16 + i * .085 + (.5 if i > 6 else 0); f = 440 * 2 ** ((m - 69) / 12); e = env(.002, 5.5, s); o += (np.sin(2 * np.pi * f * (t - s)) + .35 * np.sin(2 * np.pi * f * 2.76 * (t - s)) * np.exp(-np.maximum(0, t - s) * 8)) * e * .13
o *= np.minimum(1, (T - t) / .5); o = np.tanh(o / np.percentile(np.abs(o), 99.8) * 1.1) * .8
f = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../assets/voz/vend_magica'); w = wave.open(f + '.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((o * 32000).astype('<i2').tobytes()); w.close(); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f + '.wav', '-b:a', '112k', f + '.mp3'], check=True); os.remove(f + '.wav')
