# Partially written by AI.

resource "aws_sqs_queue" "post_status" {
  name                       = "tweeter-post-status"
  message_retention_seconds  = 345600
  visibility_timeout_seconds = 360
  sqs_managed_sse_enabled    = true
}

resource "aws_sqs_queue" "update_feed" {
  name                       = "tweeter-update-feed"
  message_retention_seconds  = 345600
  visibility_timeout_seconds = 60
  sqs_managed_sse_enabled    = true
}

resource "aws_lambda_event_source_mapping" "post_status" {
  event_source_arn        = aws_sqs_queue.post_status.arn
  function_name           = aws_lambda_function.lambda["post_update_feed_messages"].arn
  batch_size              = 1
  function_response_types = ["ReportBatchItemFailures"]
  enabled                 = true

  depends_on = [aws_iam_role_policy.lambda_sqs_access]
}

resource "aws_lambda_event_source_mapping" "update_feed" {
  event_source_arn        = aws_sqs_queue.update_feed.arn
  function_name           = aws_lambda_function.lambda["update_feeds"].arn
  batch_size              = 1
  function_response_types = ["ReportBatchItemFailures"]
  enabled                 = true

  depends_on = [aws_iam_role_policy.lambda_sqs_access]
}
