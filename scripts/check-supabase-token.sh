#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
FILE="$ROOT/.env.supabase.local"

if [[ ! -f "$FILE" ]]; then
  echo "Arquivo .env.supabase.local nao encontrado."
  exit 1
fi

set -a
# shellcheck disable=SC1090
source "$FILE"
set +a

if [[ -z "${SUPABASE_ACCESS_TOKEN:-}" ]]; then
  echo "SUPABASE_ACCESS_TOKEN ainda esta vazio em .env.supabase.local."
  exit 1
fi

REF="${SUPABASE_PROJECT_REF:-wzzobdodsewgqcbvxjhn}"
HTTP_CODE="$(
  curl -sS -o /tmp/nestora-pat-check.json -w "%{http_code}" \
    -H "Authorization: Bearer ${SUPABASE_ACCESS_TOKEN}" \
    "https://api.supabase.com/v1/projects/${REF}"
)"

python3 - "$HTTP_CODE" <<'PY'
import json
import sys
from pathlib import Path

code = sys.argv[1]
print(f"http {code}")
if code != "200":
    print("Falha ao validar o token. Confira o valor no arquivo local.")
    raise SystemExit(1)

data = json.loads(Path("/tmp/nestora-pat-check.json").read_text())
print(f"projeto {data.get('name')} {data.get('id') or data.get('ref')}")
PY
