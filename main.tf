terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region = "us-west-2" # Change this to your preferred region
}

# The Single-Table Design for all IPAM data (Tenants, Subnets, IPs, Trunks)
resource "aws_dynamodb_table" "ipam_core_table" {
  name         = "mfgcorp-ipam-table"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "PK"
  range_key    = "SK"

  attribute {
    name = "PK"
    type = "S"
  }

  attribute {
    name = "SK"
    type = "S"
  }

  tags = {
    Environment = "Production"
    Application = "IPAM-SaaS"
  }
}

output "dynamodb_table_name" {
  value = aws_dynamodb_table.ipam_core_table.name
}

output "api_gateway_endpoint" {
  value = aws_apigatewayv2_api.ipam_http_api.api_endpoint
}

output "s3_bucket_name" {
  value = aws_s3_bucket.ipam_frontend_bucket.bucket
}
