#!/usr/bin/env bash
# Run against DynamoDB Local with dummy credentials.
set -eu
unset AWS_SESSION_TOKEN AWS_PROFILE
export AWS_ACCESS_KEY_ID=local AWS_SECRET_ACCESS_KEY=local AWS_DEFAULT_REGION=us-east-1
ddb() { aws dynamodb "$@" --endpoint-url http://localhost:8000 --no-cli-pager; }

# Use a fresh local database. Stop if either demo table already exists.
for pair in PortfolioLoans:customer_id PortfolioCards:account_id; do
  table=${pair%:*}
  key=${pair#*:}
  ddb create-table --table-name "$table" \
    --attribute-definitions "AttributeName=$key,AttributeType=S" AttributeName=_id,AttributeType=S \
    --key-schema "AttributeName=$key,KeyType=HASH" AttributeName=_id,KeyType=RANGE \
    --billing-mode PAY_PER_REQUEST
  ddb wait table-exists --table-name "$table"
done

python3 - <<'PY'
import json
import subprocess

with open("sample.json", encoding="utf-8") as source:
    data = json.load(source)

for name, rows in data.items():
    requests = []
    for row in rows:
        item = {k: ({"S": v} if isinstance(v, str) else {"N": str(v)})
                for k, v in row.items()}
        requests.append({"PutRequest": {"Item": item}})
    result = subprocess.check_output([
        "aws", "dynamodb", "batch-write-item", "--endpoint-url", "http://localhost:8000",
        "--no-cli-pager", "--output", "json", "--request-items",
        json.dumps({"Portfolio" + name.title(): requests})
    ])
    if json.loads(result).get("UnprocessedItems"):
        raise SystemExit("Incomplete load. Check DynamoDB Local before querying.")
    print(f"Loaded {len(rows)} {name}")
PY
