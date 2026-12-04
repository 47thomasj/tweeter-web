#!/usr/bin/env bash

set -euo pipefail

readonly region="${AWS_REGION:-${AWS_DEFAULT_REGION:-us-east-2}}"

if ! command -v aws >/dev/null 2>&1; then
  printf 'Error: AWS CLI is required but was not found.\n' >&2
  exit 1
fi

wait_for_table() {
  aws dynamodb wait table-exists \
    --region "$region" \
    --table-name "$1"
}

raise_table_capacity() {
  local table_name="$1"
  local target_read="$2"
  local target_write="$3"
  local current_read
  local current_write

  read -r current_read current_write < <(
    aws dynamodb describe-table \
      --region "$region" \
      --table-name "$table_name" \
      --query 'Table.ProvisionedThroughput.[ReadCapacityUnits, WriteCapacityUnits]' \
      --output text
  )

  if [[ "$current_read" == "$target_read" && "$current_write" == "$target_write" ]]; then
    printf '%s is already at %s RCUs and %s WCUs.\n' \
      "$table_name" "$target_read" "$target_write"
    return
  fi

  printf 'Raising %s to %s RCUs and %s WCUs...\n' \
    "$table_name" "$target_read" "$target_write"
  aws dynamodb update-table \
    --region "$region" \
    --table-name "$table_name" \
    --provisioned-throughput \
      "ReadCapacityUnits=$target_read,WriteCapacityUnits=$target_write" \
    >/dev/null
  wait_for_table "$table_name"
}

raise_follows_index_capacity() {
  local current_read
  local current_write

  read -r current_read current_write < <(
    aws dynamodb describe-table \
      --region "$region" \
      --table-name follows \
      --query \
        'Table.GlobalSecondaryIndexes[?IndexName==`follows_index`] | [0].ProvisionedThroughput.[ReadCapacityUnits, WriteCapacityUnits]' \
      --output text
  )

  if [[ "$current_read" == "100" && "$current_write" == "3" ]]; then
    printf 'follows_index is already at 100 RCUs and 3 WCUs.\n'
    return
  fi

  printf 'Raising follows_index to 100 RCUs and 3 WCUs...\n'
  aws dynamodb update-table \
    --region "$region" \
    --table-name follows \
    --global-secondary-index-updates \
      '[{"Update":{"IndexName":"follows_index","ProvisionedThroughput":{"ReadCapacityUnits":100,"WriteCapacityUnits":3}}}]' \
    >/dev/null
  wait_for_table follows
}

raise_table_capacity follows 100 3
raise_follows_index_capacity
raise_table_capacity feed 100 100

printf 'Capacity restored. A later Terraform apply will lower it to 3 RCUs and 3 WCUs again.\n'
