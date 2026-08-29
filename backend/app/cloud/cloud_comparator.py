class CloudComparator:

    def compare(self, aws, azure, gcp, requirements=None):
        # Default fallback comparison logic
        cost_budget = requirements.monthly_budget if requirements else 500
        is_banking = False
        if requirements:
            is_banking = "bank" in requirements.description.lower() or "finance" in requirements.description.lower()

        if is_banking:
            return {
                "aws": {"cost": 8, "security": 10, "scalability": 10, "availability": 10},
                "azure": {"cost": 7, "security": 10, "scalability": 9, "availability": 10},
                "gcp": {"cost": 9, "security": 8, "scalability": 9, "availability": 9}
            }
        
        # Default Web/SaaS scores
        return {
            "aws": {
                "cost": 8 if cost_budget > 300 else 7,
                "security": 10,
                "scalability": 10,
                "availability": 10
            },
            "azure": {
                "cost": 7 if cost_budget > 300 else 6,
                "security": 10,
                "scalability": 9,
                "availability": 9
            },
            "gcp": {
                "cost": 10 if cost_budget <= 500 else 9,
                "security": 9,
                "scalability": 9,
                "availability": 9
            }
        }