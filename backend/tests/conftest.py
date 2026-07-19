import pytest
import os

# Override configurations for tests
os.environ["LOCAL_FALLBACK_MODE"] = "True"
os.environ["GCP_PROJECT_ID"] = "tournament-companion-502915"
os.environ["REDIS_HOST"] = "localhost"

@pytest.fixture(scope="session", autouse=True)
def setup_test_environment():
    """Sets up the test environment variables."""
    # Ensure any necessary setup runs here
    yield
