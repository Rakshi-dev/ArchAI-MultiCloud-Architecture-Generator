from ..providers.aws_advisor import AWSAdvisor
from ..providers.azure_advisor import AzureAdvisor
from ..providers.gcp_advisor import GCPAdvisor

class CloudOrchestrator:

    def generate(self, requirements):
        aws = AWSAdvisor().generate(requirements)
        azure = AzureAdvisor().generate(requirements)
        gcp = GCPAdvisor().generate(requirements)

        return {
            "aws": aws,
            "azure": azure,
            "gcp": gcp
        }