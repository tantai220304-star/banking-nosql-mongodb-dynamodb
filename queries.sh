#!/usr/bin/env bash
# Run against DynamoDB Local with dummy credentials.
set -eu
unset AWS_SESSION_TOKEN AWS_PROFILE
export AWS_ACCESS_KEY_ID=local AWS_SECRET_ACCESS_KEY=local AWS_DEFAULT_REGION=us-east-1
ddb() { aws dynamodb "$@" --endpoint-url http://localhost:8000 --no-cli-pager; }

# Loans for customer C001
ddb query \
  --table-name PortfolioLoans \
  --key-condition-expression "#customer = :customer" \
  --expression-attribute-names '{"#customer":"customer_id"}' \
  --expression-attribute-values '{":customer":{"S":"C001"}}' \
  --consistent-read

# Active personal loans
ddb scan \
  --table-name PortfolioLoans \
  --filter-expression "#type = :type AND #st = :status" \
  --expression-attribute-names '{"#type":"loan_type","#st":"status"}' \
  --expression-attribute-values '{":type":{"S":"Personal"},":status":{"S":"Active"}}' \
  --consistent-read

# Active cards
ddb scan \
  --table-name PortfolioCards \
  --filter-expression "#st = :status" \
  --expression-attribute-names '{"#st":"status"}' \
  --expression-attribute-values '{":status":{"S":"Active"}}' \
  --consistent-read

# Cards for account A001
ddb query \
  --table-name PortfolioCards \
  --key-condition-expression "#account = :account" \
  --expression-attribute-names '{"#account":"account_id"}' \
  --expression-attribute-values '{":account":{"S":"A001"}}' \
  --consistent-read

# Cards with daily limits of at least 2,000
ddb scan \
  --table-name PortfolioCards \
  --filter-expression "#limit >= :limit" \
  --expression-attribute-names '{"#limit":"daily_limit"}' \
  --expression-attribute-values '{":limit":{"N":"2000"}}' \
  --consistent-read
