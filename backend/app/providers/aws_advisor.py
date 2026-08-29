class AWSAdvisor:

    def generate(self, requirements):
        is_netflix = "netflix" in requirements.description.lower()
        is_banking = "bank" in requirements.description.lower()
        is_delivery = "delivery" in requirements.description.lower()

        if is_netflix:
            return {
                "provider": "AWS",
                "compute": "ECS Fargate Containers",
                "database": "DynamoDB Global Tables",
                "storage": "Amazon S3",
                "cache": "ElastiCache Redis"
            }
        elif is_banking:
            return {
                "provider": "AWS",
                "compute": "ECS Fargate (Multi-AZ)",
                "database": "RDS Aurora PostgreSQL (HA)",
                "storage": "Amazon S3 (Encrypted)",
                "cache": "ElastiCache Redis"
            }
        elif is_delivery:
            return {
                "provider": "AWS",
                "compute": "ECS Fargate / App Runner",
                "database": "RDS PostgreSQL",
                "storage": "Amazon S3",
                "cache": "ElastiCache Redis"
            }
        else:
            return {
                "provider": "AWS",
                "compute": "ECS Fargate" if requirements.expected_users >= 50000 else "App Runner",
                "database": "RDS PostgreSQL" if requirements.database_preference == "RDS" else "Aurora PostgreSQL",
                "storage": "Amazon S3",
                "cache": "ElastiCache Redis"
            }