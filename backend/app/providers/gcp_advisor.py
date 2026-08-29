class GCPAdvisor:

    def generate(self, requirements):
        is_netflix = "netflix" in requirements.description.lower()
        is_banking = "bank" in requirements.description.lower()
        is_delivery = "delivery" in requirements.description.lower()

        if is_netflix:
            return {
                "provider": "GCP",
                "compute": "Google Cloud Run / GKE",
                "database": "Google Cloud Spanner",
                "storage": "Google Cloud Storage",
                "cache": "Memorystore Redis"
            }
        elif is_banking:
            return {
                "provider": "GCP",
                "compute": "Google Cloud Run (HA)",
                "database": "Cloud SQL for PostgreSQL",
                "storage": "Google Cloud Storage (Secured)",
                "cache": "Memorystore Redis"
            }
        elif is_delivery:
            return {
                "provider": "GCP",
                "compute": "Google Cloud Run",
                "database": "Cloud SQL for PostgreSQL",
                "storage": "Google Cloud Storage",
                "cache": "Memorystore Redis"
            }
        else:
            return {
                "provider": "GCP",
                "compute": "Google Cloud Run" if requirements.expected_users >= 50000 else "Cloud Functions",
                "database": "Cloud SQL for PostgreSQL" if requirements.database_preference == "RDS" else "Cloud Spanner",
                "storage": "Google Cloud Storage",
                "cache": "Memorystore Redis"
            }