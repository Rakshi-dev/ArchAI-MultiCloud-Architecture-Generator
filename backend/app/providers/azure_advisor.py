class AzureAdvisor:

    def generate(self, requirements):
        is_netflix = "netflix" in requirements.description.lower()
        is_banking = "bank" in requirements.description.lower()
        is_delivery = "delivery" in requirements.description.lower()

        if is_netflix:
            return {
                "provider": "Azure",
                "compute": "Azure Container Apps",
                "database": "Azure Cosmos DB (SQL API)",
                "storage": "Azure Blob Storage",
                "cache": "Azure Cache for Redis"
            }
        elif is_banking:
            return {
                "provider": "Azure",
                "compute": "Azure Container Apps (HA)",
                "database": "Azure Database for PostgreSQL",
                "storage": "Azure Blob (Secured)",
                "cache": "Azure Cache for Redis"
            }
        elif is_delivery:
            return {
                "provider": "Azure",
                "compute": "Azure Container Apps / App Services",
                "database": "Azure Database for PostgreSQL",
                "storage": "Azure Blob Storage",
                "cache": "Azure Cache for Redis"
            }
        else:
            return {
                "provider": "Azure",
                "compute": "Azure Container Apps" if requirements.expected_users >= 50000 else "Azure App Service",
                "database": "Azure SQL Database" if requirements.database_preference == "RDS" else "Azure Database for PostgreSQL",
                "storage": "Azure Blob Storage",
                "cache": "Azure Cache for Redis"
            }