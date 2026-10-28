import time
from pathlib import Path
import sys

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

sys.path.insert(0, str(Path(__file__).resolve().parent))
from servidor import Rede, REDE_PATH


def testar_presence_service():
    temp_rede = Path(__file__).resolve().parent / "test_rede_presenca.json"
    if temp_rede.exists():
        temp_rede.unlink()

    rede = Rede(temp_rede)

    # 1. Presenca inicial
    p0 = rede.obter_presenca()
    assert not p0.get("ativo"), f"Presenca inicial deveria estar inativa: {p0}"
    print("[OK] 1. Presenca inicial inativa")

    # 2. Definir presenca manualmente
    p1 = rede.definir_presenca("no:ipad_marcus", superficie="iPad Marcus", modo="vrm", ativo=True)
    assert p1["ativo"] is True
    assert p1["no_id"] == "no:ipad_marcus"
    assert p1["superficie"] == "iPad Marcus"
    assert p1["modo"] == "vrm"
    print("[OK] 2. Definir presenca direta (iPad VRM)")

    # 3. Observar com corpo ativo faz takeover da encarnacao
    rede.observar("no:consola_pc", "Consola Local", {"corpo_ativo": True, "avatar_modo": "vrm", "dispositivo": "PC Blackplague"})
    p2 = rede.obter_presenca()
    assert p2["ativo"] is True
    assert p2["no_id"] == "no:consola_pc"
    assert "PC Blackplague" in p2["superficie"] or "Consola Local" in p2["superficie"]
    print("[OK] 3. Takeover da presenca via observador com corpo ativo")

    # 4. Observar com corpo desativado liberta a presenca
    rede.observar("no:consola_pc", "Consola Local", {"corpo_ativo": False})
    p3 = rede.obter_presenca()
    assert p3["ativo"] is False
    print("[OK] 4. Desligar corpo ativo liberta a presenca")

    # 5. Expirar no por TTL limpa a presenca automaticamente (sem fantasmas)
    rede.definir_presenca("no:golem_godot", superficie="Dell Golem", modo="godot", ativo=True)
    rede._nos["no:golem_godot"] = {"id": "no:golem_godot", "ts": time.time() - 40}
    p4 = rede.obter_presenca()
    assert p4["ativo"] is False, f"Presenca deveria expirar com TTL: {p4}"
    print("[OK] 5. Auto-release por TTL do no (sem presencas fantasmas)")

    if temp_rede.exists():
        temp_rede.unlink()

    print("\nTODOS OS TESTES DO PRESENCE SERVICE PASSARAM COM SUCESSO!")


if __name__ == "__main__":
    testar_presence_service()
