#!/bin/bash
# Descarga los modelos de voz, los comprime en public/voz y comprueba que son los probados.
# Uso: pip install onnx==1.19.1 && bash scripts/voces/modelos.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
aqui=$PWD
tmp=$(mktemp -d)
bajar() {
  curl -sfL --retry 3 -o "$tmp/$1.onnx" "https://huggingface.co/rhasspy/piper-voices/resolve/main/es/$2/$1.onnx"
  (cd "$tmp" && python3 "$aqui/scripts/voces/comprimir.py" "$1" "$aqui/public/voz/$3.bin")
}
bajar es_MX-claude-high es_MX/claude/high mx-mujer
bajar es_MX-ald-medium es_MX/ald/medium mx-hombre
bajar es_ES-davefx-medium es_ES/davefx/medium es-hombre-1
bajar es_ES-carlfm-medium es_ES/carlfm/medium es-hombre-2
bajar es_ES-sharvard-medium es_ES/sharvard/medium es-pareja
curl -sfL --retry 3 "https://registry.npmjs.org/onnxruntime-web/-/onnxruntime-web-1.31.1.tgz" | tar -xzf - -C "$tmp"
cp "$tmp/package/dist/ort-wasm-simd-threaded.wasm" public/voz/ort.wasm
cd public/voz && shasum -a 256 -c ../../scripts/voces/sumas.txt
