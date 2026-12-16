#!/bin/sh
# Lädt die QR-Bibliothek (MIT) einmalig lokal herunter, damit die App keine externen Requests macht.
set -e
cd "$(dirname "$0")/.."
curl -fsSL -o vendor/qrcode.min.js https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js
echo "OK: vendor/qrcode.min.js ($(wc -c < vendor/qrcode.min.js) Bytes)"
