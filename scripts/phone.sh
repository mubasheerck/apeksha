#!/bin/sh
# Serve Apeksha over HTTPS on this computer's Wi-Fi address, to open on a phone.
# Phones only allow the microphone on https:// pages, so plain http won't do.
# Usage: ./scripts/phone.sh      Stop: Ctrl+C, then docker compose --profile phone down
set -e
cd "$(dirname "$0")/.."

# This computer's address on the local network (macOS, then Linux).
IP="${IP:-$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || hostname -I 2>/dev/null | awk '{print $1}')}"
if [ -z "$IP" ]; then
  echo "Could not find this computer's Wi-Fi address. Run again as: IP=192.168.x.x ./scripts/phone.sh" >&2
  exit 1
fi

# A self-signed certificate for that address, made once per address.
mkdir -p .certs
if [ ! -f .certs/cert.pem ] || [ "$(cat .certs/ip 2>/dev/null)" != "$IP" ]; then
  openssl req -x509 -newkey rsa:2048 -nodes -days 30 \
    -keyout .certs/key.pem -out .certs/cert.pem \
    -subj "/CN=apeksha-local" -addext "subjectAltName=IP:$IP,DNS:localhost" 2>/dev/null
  echo "$IP" > .certs/ip
fi

echo ""
echo "  On your phone (same Wi-Fi), open:  https://$IP:8443"
echo "  Chrome will warn about the certificate: tap Advanced, then Proceed."
echo ""
docker compose --profile phone up phone
