#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
destination="$root/public/exploration"
source_url='https://assets.science.nasa.gov/dynamicimage/assets/science/esd/eo/images/bmng/bmng-base/january/world.200401.3x5400x2700.jpg?w=2048&h=1024&fit=clip'
expected='9304943928e5a2a3edb8ea37ec2d4c786c81355157b0130ef827dfab0ac8d206'

mkdir -p "$destination"
download="$(mktemp "$destination/earth-blue-marble.XXXXXX")"
trap 'rm -f -- "$download"' EXIT
curl --fail --location --silent --show-error --max-time 60 "$source_url" -o "$download"
actual="$(shasum -a 256 "$download" | cut -d ' ' -f 1)"
if [[ "$actual" != "$expected" ]]; then
  printf '%s\n' "L’image diffère du jeu de données validé. Le fichier du projet est conservé." >&2
  exit 1
fi
mv -- "$download" "$destination/earth-blue-marble.jpg"
