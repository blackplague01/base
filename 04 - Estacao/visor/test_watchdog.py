"""Testes do watchdog observador (Cao R7): sonda por fases.

Corre com servidores locais descartaveis em portas efemeras — nao toca
nos servicos reais (:8770/:8778) nem em ficheiros de estado reais.

    C:\\Python314\\python.exe test_watchdog.py
"""

import json
import socket
import threading
import time
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from watchdog import sondar


class _HandlerIdentidade(BaseHTTPRequestHandler):
    contador = 0

    def log_message(self, *args):  # noqa: D102 - silencia log do servidor
        pass

    def do_GET(self):
        _HandlerIdentidade.contador += 1
        corpo = json.dumps(
            {
                "ok": True,
                "servico": "teste-svc",
                "pid": 4242,
                "porta": self.server.server_address[1],
                "versao": "0-test",
                "uptime_s": 7,
                "contador": _HandlerIdentidade.contador,
            }
        ).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(corpo)))
        self.end_headers()
        self.wfile.write(corpo)


class _HandlerTexto(BaseHTTPRequestHandler):
    def log_message(self, *args):  # noqa: D102
        pass

    def do_GET(self):
        corpo = b"ola"
        self.send_response(200)
        self.send_header("Content-Length", str(len(corpo)))
        self.end_headers()
        self.wfile.write(corpo)


class WatchdogSondarTest(unittest.TestCase):
    def _subir(self, handler):
        srv = ThreadingHTTPServer(("127.0.0.1", 0), handler)
        t = threading.Thread(target=srv.serve_forever, daemon=True)
        t.start()
        self.addCleanup(srv.shutdown)
        return srv.server_address[1]

    def test_ok_com_identidade(self):
        porta = self._subir(_HandlerIdentidade)
        classe, det = sondar(porta, "/health", "teste-svc")
        self.assertEqual(classe, "ok")
        self.assertEqual(det["pid"], 4242)
        self.assertEqual(det["porta"], porta)
        self.assertGreaterEqual(det["contador"], 1)

    def test_corpo_invalido_sem_identidade(self):
        porta = self._subir(_HandlerTexto)
        classe, _det = sondar(porta, "/health", "teste-svc")
        self.assertEqual(classe, "corpo_invalido")

    def test_refused_porta_fechada(self):
        s = socket.socket()
        s.bind(("127.0.0.1", 0))
        s.listen(1)
        porta = s.getsockname()[1]
        s.close()
        classe, _det = sondar(porta, "/health", "teste-svc")
        self.assertEqual(classe, "refused")

    def test_timeout_read_socket_mudo(self):
        # O caso 8776: TCP aceita, aplicacao nunca responde.
        s = socket.socket()
        s.bind(("127.0.0.1", 0))
        s.listen(1)
        porta = s.getsockname()[1]

        def _pendurar():
            try:
                conn, _ = s.accept()
                time.sleep(3)
                conn.close()
            except OSError:
                pass

        t = threading.Thread(target=_pendurar, daemon=True)
        t.start()
        try:
            classe, det = sondar(
                porta, "/muse/health", "ponte-muse-raven",
                total_s=0.8, connect_s=0.5,
            )
        finally:
            s.close()
        self.assertEqual(classe, "timeout_read")
        self.assertIn("connect_ms", det)


if __name__ == "__main__":
    unittest.main()
