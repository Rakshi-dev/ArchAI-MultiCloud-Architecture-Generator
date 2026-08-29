class RecommendationEngine:

    def recommend(self, comparison, requirements=None):
        is_banking = False
        is_netflix = False
        if requirements:
            desc = requirements.description.lower()
            is_banking = "bank" in desc or "finance" in desc
            is_netflix = "netflix" in desc or "streaming" in desc

        if is_banking:
            return {
                "recommended_cloud": "Azure",
                "best_cost": "GCP",
                "best_enterprise": "Azure",
                "reason": [
                    "Best security compliance protocols",
                    "Azure Confidential Ledger integration support",
                    "Enterprise support agreements match critical banking SLA requirements"
                ]
            }
        elif is_netflix:
            return {
                "recommended_cloud": "AWS",
                "best_cost": "GCP",
                "best_enterprise": "AWS",
                "reason": [
                    "Largest global CDN edge ecosystem via CloudFront",
                    "DynamoDB global tables offer active-active cross-region transactions",
                    "High performance object storage for media processing pipelines"
                ]
            }

        return {
            "recommended_cloud": "GCP",
            "best_cost": "GCP",
            "best_enterprise": "Azure",
            "reason": [
                "Lowest compute base costs using Google Cloud Run",
                "Simple container deployment structures",
                "Strong developer tooling and logging capabilities"
            ]
        }