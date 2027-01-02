#!/bin/bash
# Limpa e dá corpo às falas gravadas do vendedor ambulante. uso: tools/voz_vendedor.sh <gravação> <oi|loja|tchau>
# corta o silêncio, tira o ronco e o chiado, tira a voz "de caixa", dá peso e clareza, segura os "s", iguala a força e deixa no volume das outras falas do jogo
set -e; S="$(dirname "$0")/../assets/voz/vend_$2.mp3"; W=$(mktemp --suffix=.wav)
ffmpeg -y -v error -i "$1" -af "silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.04,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.10,areverse,highpass=f=75:p=2,afftdn=nr=10:nf=-55,equalizer=f=150:t=q:w=0.9:g=2.5,equalizer=f=380:t=q:w=1.1:g=-2.5,equalizer=f=3200:t=q:w=1:g=2.5,equalizer=f=9500:t=q:w=0.8:g=1.5,deesser=i=0.35,volume=8dB,acompressor=threshold=-24dB:ratio=3:attack=6:release=120:makeup=3" "$W"
L=$(ffmpeg -nostdin -hide_banner -i "$W" -af ebur128 -f null - 2>&1 | grep " I:" | tail -1 | grep -oE '[-][0-9.]+'); G=$(python3 -c "print(-15.8-($L))")
ffmpeg -y -v error -i "$W" -af "volume=${G}dB,alimiter=limit=0.84:attack=3:release=60:level=0,afade=t=in:d=0.015,areverse,afade=t=in:d=0.07,areverse" -ar 44100 -ac 1 -b:a 128k "$S"
