# The lightweight HTTP API Gateway
resource "aws_apigatewayv2_api" "ipam_http_api" {
  name          = "mfgcorp-ipam-api"
  protocol_type = "HTTP"
  
  cors_configuration {
    allow_origins = ["*"] # We will lock this down to your CloudFront domain later
    allow_methods = ["GET", "POST", "PUT", "DELETE", "OPTIONS"]
    allow_headers = ["Content-Type", "Authorization"]
    max_age       = 300
  }
}

# The default stage that auto-deploys when we add routes
resource "aws_apigatewayv2_stage" "default_stage" {
  api_id      = aws_apigatewayv2_api.ipam_http_api.id
  name        = "$default"
  auto_deploy = true
}
