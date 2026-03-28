#!/bin/sh

echo "[NGINX] Creating symlinks..."

mkdir -p /etc/nginx/sites-enabled

ln -sf /etc/nginx/sites-available/* /etc/nginx/sites-enabled/

ls -l /etc/nginx/sites-enabled

echo "[NGINX] Symlinks created successfully"