# Partially written by AI.

# Lambda execution role

data "aws_iam_policy_document" "lambda_assume_role" {
  statement {
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["lambda.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "lambda_execution" {
  name               = "tweeter-lambda-execution-role"
  assume_role_policy = data.aws_iam_policy_document.lambda_assume_role.json
}

resource "aws_iam_role_policy_attachment" "lambda_logging" {
  role       = aws_iam_role.lambda_execution.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

data "aws_iam_policy_document" "lambda_s3_image_access" {
  statement {
    actions = [
      "s3:DeleteObject",
      "s3:GetObject",
      "s3:PutObject",
      "s3:PutObjectAcl",
    ]

    resources = ["${aws_s3_bucket.user_images.arn}/image/*"]
  }
}

resource "aws_iam_role_policy" "lambda_s3_image_access" {
  name   = "tweeter-lambda-s3-image-access"
  role   = aws_iam_role.lambda_execution.id
  policy = data.aws_iam_policy_document.lambda_s3_image_access.json
}

data "aws_iam_policy_document" "lambda_sqs_access" {
  statement {
    actions = ["sqs:SendMessage"]

    resources = [
      aws_sqs_queue.post_status.arn,
      aws_sqs_queue.update_feed.arn,
    ]
  }

  statement {
    actions = [
      "sqs:ChangeMessageVisibility",
      "sqs:DeleteMessage",
      "sqs:GetQueueAttributes",
      "sqs:ReceiveMessage",
    ]

    resources = [
      aws_sqs_queue.post_status.arn,
      aws_sqs_queue.update_feed.arn,
    ]
  }
}

resource "aws_iam_role_policy" "lambda_sqs_access" {
  name   = "tweeter-lambda-sqs-access"
  role   = aws_iam_role.lambda_execution.id
  policy = data.aws_iam_policy_document.lambda_sqs_access.json
}
