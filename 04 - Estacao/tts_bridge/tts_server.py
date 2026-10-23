"""Servidor TTS local isolado. Backends, em ordem de preferencia:

    1. Kokoro (ONNX, CPU)  — vozes pt-BR (pf_dora FEMININA, pm_alex, pm_santa)
    2. Piper  (ONNX, CPU)  — vozes pt-BR (todas masculinas: faber, edresson)
    3. SAPI   (Windows)    — voz nativa pt-BR (maria, feminina)

Endpoints:
    GET  /health            -> estado + vozes disponiveis
    POST /tts               -> {"text": "...", "voice": "dora"} devolve audio/wav

Uso:
    .venv\\Scripts\\python.exe tts_server.py --port 8123

Observacoes:
    - Kokoro so entra no ar se `kokoro-onnx` estiver instalado E o modelo existir
      em models/kokoro-v1.0.onnx + models/voices-v1.0.bin (rode .\\instalar.ps1).
    - Sem Kokoro, o servidor cai para Piper/SAPI sem quebrar.
    - KOKORO_THREADS (env, padrao 4): no i5-8250U medido, 4 threads > 8 (hyperthread
      atrapalha). Ajuste conforme a maquina.
"""

import argparse
import io
import json
import os
import subprocess
import sys
import tempfile
import urllib.request
import wave
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
MODELS_DIR = os.path.join(ROOT, "models")

# Piper pt-BR: todas as vozes oficiais sao MASCULINAS.
PIPER_VOICES = {
    "faber": "pt_BR-faber-medium.onnx",
    "edresson": "pt_BR-edresson-low.onnx",
}
# Vozes nativas do Windows (SAPI). Zero download; "maria" e FEMININA pt-BR.
SAPI_VOICES = {
    "maria": "Microsoft Maria Desktop",
}
# Kokoro (ONNX local). pt-BR: dora e FEMININA.
KOKORO_VOICES = {
    "dora": "pf_dora",
    "alex": "pm_alex",
    "santa": "pm_santa",
}
# MISTURAS: a voz nao tem de ser uma so'. O Kokoro aceita o style vector pronto
# (create(voice=NDArray)), entao duas vozes somam-se por peso. "dora_doce"
# mantem o fonemizador pt-BR da dora e empresta o "ar" suave da af_nicole.
KOKORO_BLENDS = {
    "dora_doce": (("pf_dora", 0.75), ("af_nicole", 0.25)),
}
# PRESETS DE TIMBRE (FFmpeg): aplicados DEPOIS da sintese, sobre o WAV pronto.
# "veludo": -1 semitom (peito/rouquidao), proximidade no grave, presenca no
# sussurro, compressao para colar tudo e uma dobra curta que simula respiracao.
PRESETS = {
    "veludo": (
        "rubberband=pitch=0.94,"
        "highpass=f=90,"
        "equalizer=f=250:t=q:w=1:g=2.5,"
        "equalizer=f=3200:t=q:w=1.2:g=1.2,"
        "acompressor=threshold=-18dB:ratio=3:attack=5:release=120,"
        "aecho=0.8:0.9:18|36:0.12|0.08,"
        # O eco derruba o pico ~7 dB: normaliza-se no fim para a voz nao
        # ficar mais baixa que as outras (loudnorm reamostra; o -ar repoe).
        "alimiter=limit=0.95,loudnorm=I=-16:TP=-1.5:LRA=11"
    ),
}
KOKORO_MODEL = os.path.join(MODELS_DIR, "kokoro-v1.0.onnx")
KOKORO_VOICES_BIN = os.path.join(MODELS_DIR, "voices-v1.0.bin")
KOKORO_THREADS = int(os.getenv("KOKORO_THREADS", "4"))
KOKORO_ENABLED = os.getenv("KOKORO_ENABLED", "1") != "0"

MAX_TEXT = 800

_piper_loaded: dict = {}
_kokoro = None
_styles: dict = {}


def kokoro_available() -> bool:
    if not KOKORO_ENABLED:
        return False
    if not (os.path.isfile(KOKORO_MODEL) and os.path.isfile(KOKORO_VOICES_BIN)):
        return False
    try:
        import kokoro_onnx  # noqa: F401
    except ImportError:
        return False
    return True


VOICES = {**PIPER_VOICES, **SAPI_VOICES}
if kokoro_available():
    VOICES.update(KOKORO_VOICES)
    VOICES.update({nome: nome for nome in KOKORO_BLENDS})
DEFAULT_VOICE = "dora" if "dora" in VOICES else "maria"


# ── KOKORO ──────────────────────────────────────────────────────────────────
def get_kokoro():
    global _kokoro
    if _kokoro is None:
        import onnxruntime as rt
        from kokoro_onnx import Kokoro

        so = rt.SessionOptions()
        # 4 threads fisicos: medido melhor que 8 (hyperthread) nesta CPU.
        so.intra_op_num_threads = KOKORO_THREADS
        so.graph_optimization_level = rt.GraphOptimizationLevel.ORT_ENABLE_ALL
        sess = rt.InferenceSession(
            KOKORO_MODEL, sess_options=so, providers=["CPUExecutionProvider"]
        )
        _kokoro = Kokoro.from_session(sess, KOKORO_VOICES_BIN)
        print(f"[tts_bridge] Kokoro carregado ({KOKORO_THREADS} threads).")
    return _kokoro


def _kokoro_style(voice_name: str):
    """Style vector da voz: direto, ou a soma pesada de um blend (1x)."""
    import numpy as np

    kokoro = get_kokoro()
    pesos = KOKORO_BLENDS.get(voice_name)
    if not pesos:
        return kokoro.get_voice_style(KOKORO_VOICES[voice_name])
    if voice_name not in _styles:
        estilo = None
        for nome, peso in pesos:
            base = kokoro.get_voice_style(nome) * np.float32(peso)
            estilo = base if estilo is None else estilo + base
        if estilo is None:  # blend vazio: cai na voz base
            return kokoro.get_voice_style(KOKORO_VOICES["dora"])
        _styles[voice_name] = estilo.astype(np.float32)
    return _styles[voice_name]


def synth_kokoro(voice_name: str, text: str, speed: float = 1.0) -> bytes:
    import numpy as np

    kokoro = get_kokoro()
    samples, rate = kokoro.create(
        text, voice=_kokoro_style(voice_name), lang="pt-br", speed=speed
    )
    pcm = (np.clip(samples, -1.0, 1.0) * 32767.0).astype("<i2").tobytes()
    return _pcm_to_wav(pcm, rate)


# ── PIPER ───────────────────────────────────────────────────────────────────
def get_piper_voice(name: str):
    if name not in PIPER_VOICES:
        raise KeyError(name)
    if name not in _piper_loaded:
        from piper import PiperVoice

        path = os.path.join(MODELS_DIR, PIPER_VOICES[name])
        if not os.path.isfile(path):
            raise FileNotFoundError(path)
        _piper_loaded[name] = PiperVoice.load(path)
    return _piper_loaded[name]


def synth_piper(voice_name: str, text: str) -> bytes:
    voice = get_piper_voice(voice_name)
    pcm = b"".join(chunk.audio_int16_bytes for chunk in voice.synthesize(text))
    return _pcm_to_wav(pcm, voice.config.sample_rate)


# ── SAPI (Windows) ──────────────────────────────────────────────────────────
def synth_sapi(voice_name: str, text: str) -> bytes:
    """Voz nativa do Windows via System.Speech (sem dependencia extra)."""
    sapi_voice = SAPI_VOICES[voice_name]
    with tempfile.TemporaryDirectory() as td:
        txt_path = os.path.join(td, "in.txt")
        wav_path = os.path.join(td, "out.wav")
        with open(txt_path, "w", encoding="utf-8") as fh:
            fh.write(text)
        script = (
            "Add-Type -AssemblyName System.Speech;"
            "$s=New-Object System.Speech.Synthesis.SpeechSynthesizer;"
            f"$s.SelectVoice('{sapi_voice}');"
            f"$s.SetOutputToWaveFile('{wav_path}');"
            f"$s.Speak([IO.File]::ReadAllText('{txt_path}',[Text.Encoding]::UTF8));"
            "$s.Dispose()"
        )
        subprocess.run(
            ["powershell", "-NoProfile", "-NonInteractive", "-Command", script],
            check=True,
            capture_output=True,
            timeout=60,
        )
        with open(wav_path, "rb") as fh:
            return fh.read()


def _pcm_to_wav(pcm: bytes, rate: int) -> bytes:
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(rate)
        wav.writeframes(pcm)
    return buf.getvalue()


def _apply_preset(wav_bytes: bytes, preset: str) -> bytes:
    """Passa o WAV pela cadeia FFmpeg do preset. Sem ffmpeg, devolve o cru."""
    cadeia = PRESETS.get(preset)
    if not cadeia:
        return wav_bytes
    try:
        with tempfile.TemporaryDirectory() as td:
            entrada = os.path.join(td, "in.wav")
            saida = os.path.join(td, "out.wav")
            with open(entrada, "wb") as fh:
                fh.write(wav_bytes)
            with wave.open(entrada) as origem:
                taxa = origem.getframerate()
            subprocess.run(
                [
                    "ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
                    "-i", entrada, "-af", cadeia,
                    # O loudnorm reamostra para 192 kHz: repoe a taxa de origem.
                    "-ar", str(taxa), "-c:a", "pcm_s16le", saida,
                ],
                check=True,
                capture_output=True,
                timeout=30,
            )
            with open(saida, "rb") as fh:
                return fh.read()
    except (OSError, subprocess.SubprocessError) as exc:
        # O timbre e' enfeite: se o ffmpeg falhar, a Raven fala sem ele.
        print(f"[tts_bridge] preset '{preset}' falhou ({exc}) - audio cru.")
        return wav_bytes


def synth_wav(
    voice_name: str, text: str, speed: float = 1.0, preset: str = ""
) -> bytes:
    if voice_name in SAPI_VOICES:
        wav = synth_sapi(voice_name, text)
    elif voice_name in KOKORO_VOICES or voice_name in KOKORO_BLENDS:
        wav = synth_kokoro(voice_name, text, speed)
    else:
        wav = synth_piper(voice_name, text)
    return _apply_preset(wav, preset) if preset else wav


class Handler(BaseHTTPRequestHandler):
    def _send(self, code: int, body: bytes, content_type: str) -> None:
        self.send_response(code)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _json(self, code: int, payload: dict) -> None:
        self._send(code, json.dumps(payload).encode("utf-8"), "application/json")

    def do_GET(self) -> None:
        if self.path.split("?")[0] == "/health":
            self._json(
                200,
                {
                    "ok": True,
                    "voices": list(VOICES),
                    "presets": list(PRESETS),
                    "default": DEFAULT_VOICE,
                    "backend_default": (
                        "kokoro" if DEFAULT_VOICE in KOKORO_VOICES else "sapi"
                    ),
                },
            )
        else:
            self._json(404, {"error": "not found"})

    def do_POST(self) -> None:
        if self.path.split("?")[0] != "/tts":
            self._json(404, {"error": "not found"})
            return
        try:
            length = int(self.headers.get("Content-Length", 0))
            data = json.loads(self.rfile.read(length) or b"{}")
            text = str(data.get("text", "")).strip()
            voice = str(data.get("voice", DEFAULT_VOICE))
            # O ANDAMENTO: 1.0 e' o natural; abaixo disso a fala abranda.
            try:
                speed = float(data.get("speed", 1.0))
            except (TypeError, ValueError):
                speed = 1.0
            speed = min(2.0, max(0.5, speed))
            preset = str(data.get("preset", "")).strip()
            if preset not in PRESETS:
                preset = ""
            if voice not in VOICES:
                voice = DEFAULT_VOICE
            if not text:
                self._json(400, {"error": "text vazio"})
                return
            if len(text) > MAX_TEXT:
                text = text[:MAX_TEXT]
            self._send(200, synth_wav(voice, text, speed, preset), "audio/wav")
        except KeyError as exc:
            self._json(400, {"error": f"voz desconhecida: {exc}"})
        except Exception as exc:  # noqa: BLE001
            self._json(500, {"error": str(exc)})

    def log_message(self, fmt: str, *args) -> None:
        pass


class _SingleInstanceServer(ThreadingHTTPServer):
    """Recusa o segundo bind na mesma porta.

    O default do Python (allow_reuse_address=1) deixa uma segunda instancia
    roubar a porta e ficar a frente da saudavel como um "servidor oco"
    (sem Kokoro carregado) — era o que silenciava a Raven.
    """

    allow_reuse_address = False


def _already_running(host: str, port: int) -> bool:
    """True se ja existe um tts_bridge saudavel respondendo nesta porta."""
    if host in ("0.0.0.0", ""):
        host = "127.0.0.1"
    try:
        with urllib.request.urlopen(f"http://{host}:{port}/health", timeout=1.5) as resp:
            return resp.status == 200
    except Exception:  # noqa: BLE001
        return False


def main() -> None:
    parser = argparse.ArgumentParser(description="Servidor TTS local (Kokoro/Piper/SAPI)")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8123)
    parser.add_argument(
        "--force",
        action="store_true",
        help="sobe mesmo se ja houver uma instancia respondendo (nao recomendado).",
    )
    args = parser.parse_args()

    if not args.force and _already_running(args.host, args.port):
        print(
            f"[tts_bridge] ja existe uma instancia ativa em "
            f"{args.host}:{args.port} — encerrando sem subir uma duplicata."
        )
        return

    print(f"[tts_bridge] ouvindo em http://{args.host}:{args.port}")
    print(f"[tts_bridge] vozes: {', '.join(VOICES)} | padrao: {DEFAULT_VOICE}")
    if "dora" not in VOICES:
        print(
            "[tts_bridge] Kokoro indisponivel (rode .\\instalar.ps1) — "
            "usando fallback Piper/SAPI."
        )
    # Pre-aquecimento: carrega o Kokoro ANTES de servir, para o primeiro pedido
    # nao pagar os ~300 MB de carregamento (era o que estourava o timeout do hub).
    if DEFAULT_VOICE in KOKORO_VOICES:
        try:
            get_kokoro()
        except Exception as exc:  # noqa: BLE001
            print(f"[tts_bridge] prewarm falhou ({exc}) — segue em modo frio.")

    try:
        _SingleInstanceServer((args.host, args.port), Handler).serve_forever()
    except OSError as exc:
        print(f"[tts_bridge] porta {args.port} ocupada ({exc}) — encerrando sem roubar a porta.")
        sys.exit(1)


if __name__ == "__main__":
    main()
