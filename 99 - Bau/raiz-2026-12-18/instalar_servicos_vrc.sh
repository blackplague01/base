#!/bin/bash
set -e

echo "=== [RAVEN] Instalando Servicos Vitais do Macbunto (VNC, noVNC, Samba) ==="

# 1. Instalar pacotes necessarios
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y x11vnc novnc websockify samba

# 2. Criar servico systemd para x11vnc (captura de tela :0 do LightDM)
cat << 'EOF' > /etc/systemd/system/x11vnc.service
[Unit]
Description=VNC Server para Display :0 Macbunto
After=lightdm.service

[Service]
Type=simple
ExecStart=/usr/bin/x11vnc -display :0 -auth guess -forever -loop -noxdamage -repeat -rfbport 5900 -shared
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF

# 3. Criar servico systemd para noVNC (porta web 6080)
cat << 'EOF' > /etc/systemd/system/novnc.service
[Unit]
Description=noVNC Web Interface Macbunto (:6080)
After=x11vnc.service

[Service]
Type=simple
ExecStart=/usr/bin/websockify --web /usr/share/novnc 6080 localhost:5900
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF

# 4. Configurar compartilhamento Samba para ~/raven
SMB_CONF="/etc/samba/smb.conf"
if ! grep -q "\[raven\]" "$SMB_CONF"; then
cat << 'EOF' >> "$SMB_CONF"

[raven]
   path = /home/desktop/raven
   browseable = yes
   read only = no
   guest ok = yes
   create mask = 0777
   directory mask = 0777
   force user = desktop
EOF
fi

# 5. Recarregar systemd e iniciar todos os servicos
systemctl daemon-reload
systemctl enable x11vnc novnc smbd
systemctl restart x11vnc novnc smbd

echo "=== [RAVEN] Servicos instalados e ativados com sucesso! ==="
systemctl is-active x11vnc novnc smbd