# 1. Package the Python code into a ZIP file for deployment
# (Create a folder named 'backend' and put an empty 'app.py' in it for now)
data "archive_file" "lambda_zip" {
  type        = "zip"
  source_dir  = "${path.module}/../backend"
  output_path = "${path.module}/lambda_payload.zip"
}

# 2. Define the IAM Role for the Lambda function
resource "aws_iam_role" "lambda_exec_role" {
  name = "mfgcorp-ipam-lambda-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Action = "sts:AssumeRole"
      Effect = "Allow"
      Principal = {
        Service = "lambda.amazonaws.com"
      }
    }]
  })
}

# 3. Grant the Lambda permission to read/write to your DynamoDB table
resource "aws_iam_role_policy" "lambda_dynamodb_policy" {
  name = "mfgcorp-ipam-dynamodb-policy"
  role = aws_iam_role.lambda_exec_role.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "dynamodb:PutItem",
          "dynamodb:GetItem",
          "dynamodb:UpdateItem",
          "dynamodb:DeleteItem",
          "dynamodb:Query",
          "dynamodb:Scan"
        ]
        # Reference the table created in main.tf
        Resource = aws_dynamodb_table.ipam_core_table.arn 
      }
    ]
  })
}

# 4. CRITICAL COST SAVING: Restrict CloudWatch Log Retention
resource "aws_cloudwatch_log_group" "lambda_log_group" {
  name              = "/aws/lambda/mfgcorp-ipam-backend"
  retention_in_days = 14 # Destroys old logs automatically so you don't pay for storage
}

# 5. The Core Compute Layer (AWS Lambda)
resource "aws_lambda_function" "ipam_backend" {
  function_name    = "mfgcorp-ipam-backend"
  role             = aws_iam_role.lambda_exec_role.arn
  handler          = "app.handler" # Tells AWS to look for a 'handler' function in 'app.py'
  runtime          = "python3.12"
  architectures    = ["arm64"]     # Runs on Graviton2 (cheaper, faster)
  timeout          = 10            # Kills the script if it hangs for 10 seconds
  memory_size      = 128           # Smallest, cheapest tier. Plenty for a Python API

  filename         = data.archive_file.lambda_zip.output_path
  source_code_hash = data.archive_file.lambda_zip.output_base64sha256

  environment {
    variables = {
      TABLE_NAME = aws_dynamodb_table.ipam_core_table.name
    }
  }

  # Ensure the log group exists before the Lambda runs
  depends_on = [aws_cloudwatch_log_group.lambda_log_group]
}

# 6. Connect the HTTP API Gateway to the Lambda
resource "aws_apigatewayv2_integration" "lambda_integration" {
  api_id             = aws_apigatewayv2_api.ipam_http_api.id
  integration_type   = "AWS_PROXY"
  integration_method = "POST"
  integration_uri    = aws_lambda_function.ipam_backend.invoke_arn
}

# Route ALL traffic from the API to this single Lambda
resource "aws_apigatewayv2_route" "catch_all_route" {
  api_id    = aws_apigatewayv2_api.ipam_http_api.id
  route_key = "ANY /{proxy+}"
  target    = "integrations/${aws_apigatewayv2_integration.lambda_integration.id}"
}

# Grant API Gateway permission to trigger the Lambda
resource "aws_lambda_permission" "api_gw_permission" {
  statement_id  = "AllowExecutionFromAPIGateway"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.ipam_backend.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.ipam_http_api.execution_arn}/*/*"
}
