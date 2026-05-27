# Random string to ensure a globally unique S3 bucket name
resource "random_id" "bucket_suffix" {
  byte_length = 4
}

# S3 Bucket for the React SPA
resource "aws_s3_bucket" "ipam_frontend_bucket" {
  bucket = "mfgcorp-ipam-frontend-${random_id.bucket_suffix.hex}"
}

# Ensure the bucket itself is private (CloudFront will access it via OAC)
resource "aws_s3_bucket_public_access_block" "frontend_access_block" {
  bucket = aws_s3_bucket.ipam_frontend_bucket.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}
