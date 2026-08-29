variable "aws_region" {
  description = "AWS region to deploy resources"
  type        = string
  default     = "us-east-1"
}

variable "project_name" {
  description = "Name of the project to be used as prefix"
  type        = string
  default     = "archai"
}

variable "environment" {
  description = "Target environment deployment"
  type        = string
  default     = "production"
}

variable "db_username" {
  description = "Database administrator username"
  type        = string
  default     = "dbadmin"
}

variable "db_password" {
  description = "Database administrator password"
  type        = string
  sensitive   = true
  default     = "SuperSecurePassword123!"
}

variable "groq_api_key" {
  description = "API Key for Groq cloud inference"
  type        = string
  sensitive   = true
}

variable "jwt_secret_key" {
  description = "Secret key used to encrypt/decrypt auth tokens"
  type        = string
  sensitive   = true
  default     = "archai-default-long-and-secure-jwt-key"
}
