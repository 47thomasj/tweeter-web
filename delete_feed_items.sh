#!/usr/bin/env bash

set -euo pipefail

script_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
terraform_dir="$script_dir/terraform"
readonly resource_address="aws_dynamodb_table.feed"

if ! command -v terraform >/dev/null 2>&1; then
  printf 'Error: terraform is required but was not found.\n' >&2
  exit 1
fi

printf 'Replacing the DynamoDB feed table through Terraform...\n'
terraform -chdir="$terraform_dir" apply \
  -auto-approve \
  -replace="$resource_address" \
  -target="$resource_address" \
  "$@"
printf 'Finished replacing the DynamoDB feed table.\n'
