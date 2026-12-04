#!/usr/bin/env bash

set -euo pipefail

readonly TABLE_NAME="${1:-feed}"
readonly LOG_INTERVAL=500
readonly MAX_BATCH_SIZE=25

export AWS_PAGER=""

if ! command -v aws >/dev/null 2>&1; then
  printf 'Error: aws is required but was not found.\n' >&2
  exit 1
fi

deleted=0

count_delete_requests() {
  local requests="$1"
  local count=0

  while [[ "$requests" == *'"DeleteRequest"'* ]]; do
    requests="${requests#*\"DeleteRequest\"}"
    count=$((count + 1))
  done

  printf '%d\n' "$count"
}

delete_batch() {
  local pending_requests="$1"
  local request_items
  local pending_count
  local unprocessed_count
  local processed_count
  local retry_delay=1

  pending_count="$(count_delete_requests "$pending_requests")"

  while ((pending_count > 0)); do
    request_items="$(printf '{"%s":%s}' "$TABLE_NAME" "$pending_requests")"
    pending_requests="$(
      aws dynamodb batch-write-item \
        --request-items "$request_items" \
        --query "UnprocessedItems.${TABLE_NAME}" \
        --output json
    )"

    unprocessed_count="$(count_delete_requests "$pending_requests")"
    processed_count=$((pending_count - unprocessed_count))
    deleted=$((deleted + processed_count))

    if ((deleted > 0 && deleted % LOG_INTERVAL == 0)); then
      printf 'Deleted %d items from "%s".\n' "$deleted" "$TABLE_NAME"
    fi

    if ((unprocessed_count > 0)); then
      sleep "$retry_delay"
      if ((retry_delay < 16)); then
        retry_delay=$((retry_delay * 2))
      fi
    fi

    pending_count="$unprocessed_count"
  done
}

printf 'Deleting all items from DynamoDB table "%s"...\n' "$TABLE_NAME"

while true; do
  until_next_log=$((LOG_INTERVAL - (deleted % LOG_INTERVAL)))
  scan_limit="$MAX_BATCH_SIZE"
  if ((until_next_log < scan_limit)); then
    scan_limit="$until_next_log"
  fi

  delete_requests="$(
    aws dynamodb scan \
      --table-name "$TABLE_NAME" \
      --consistent-read \
      --projection-expression '#pk, #sk' \
      --expression-attribute-names '{"#pk":"feed_user_alias","#sk":"sort_key"}' \
      --limit "$scan_limit" \
      --no-paginate \
      --query 'Items[].{DeleteRequest: {Key: {feed_user_alias: feed_user_alias, sort_key: sort_key}}}' \
      --output json
  )"

  item_count="$(count_delete_requests "$delete_requests")"
  if ((item_count == 0)); then
    break
  fi

  delete_batch "$delete_requests"
done

printf 'Finished. Deleted %d items from "%s".\n' "$deleted" "$TABLE_NAME"
