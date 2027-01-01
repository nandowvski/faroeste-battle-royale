# Gera as falas do Trinity (assets/voz/*.mp3) a partir de tools/vozes.json. Uso: python3 tools/vozes.py PASTA_DO_MODELO [fala ...]
# Precisa: pip install sherpa-onnx soundfile numpy espeakng-loader phonemizer-fork; ffmpeg; e o modelo kokoro-multi-lang-v1_0 (github.com/k2-fsa/sherpa-onnx, versão tts-models).
# O pacote do sherpa-onnx não traz o tradutor de português para fonemas, por isso o phonemizer faz essa parte aqui.
import json, os, subprocess, sys, tempfile
import numpy as np, soundfile as sf, sherpa_onnx as s, espeakng_loader as e
from phonemizer.backend.espeak.wrapper import EspeakWrapper as W
W.set_library(e.get_library_path()); W.set_data_path(e.get_data_path())
from phonemizer import phonemize
AQUI = os.path.dirname(os.path.abspath(__file__)); K = sys.argv[1].rstrip('/') + '/'; L = json.load(open(AQUI + '/vozes.json', encoding='utf8'))
voz = s.OfflineTts(s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(kokoro=s.OfflineTtsKokoroModelConfig(model=K + 'model.onnx', voices=K + 'voices.bin', tokens=K + 'tokens.txt'), num_threads=4)))
CORTE = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence='
TRATA = f'{CORTE}0.03,areverse,{CORTE}0.12,areverse,asetrate=24000*0.89,aresample=44100,atempo=1.19,highpass=f=75,equalizer=f=170:t=q:w=1:g=2.5,equalizer=f=450:t=q:w=1.2:g=-2,equalizer=f=3200:t=q:w=1:g=2.5,acompressor=threshold=-20dB:ratio=3:attack=6:release=120:makeup=2,loudnorm=I=-16:TP=-1.5:LRA=7'
for n in sys.argv[2:] or L:
    p = phonemize(L[n], 'pt-br', preserve_punctuation=True, with_stress=True).strip().replace('trˌinˈiti', 'trˈiniti')
    g = s.GenerationConfig(); g.sid = 43; g.speed = 1.0; g.phoneme_codepoints = [[ord(c) for c in p]]  # 43 = pm_alex
    a = voz.generate(L[n], g)
    with tempfile.NamedTemporaryFile(suffix='.wav') as t:
        sf.write(t.name, np.array(a.samples, dtype=np.float32), a.sample_rate)
        subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', t.name, '-af', TRATA, '-ar', '44100', '-ac', '1', '-b:a', '80k', f'{AQUI}/../assets/voz/{n}.mp3'], check=True)
    print(n)
