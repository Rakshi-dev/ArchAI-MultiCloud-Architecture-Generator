import unittest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.main import app
from app.database import Base, get_db

# Setup test SQLite DB
SQLALCHEMY_DATABASE_URL = "sqlite:///./test.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Override get_db dependency
def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db

class AuthTests(unittest.TestCase):
    def setUp(self):
        # Create database tables
        Base.metadata.create_all(bind=engine)
        self.client = TestClient(app)

    def tearDown(self):
        # Drop database tables
        Base.metadata.drop_all(bind=engine)

    def test_register_and_login_flow(self):
        # 1. Register user
        register_payload = {
            "name": "Test User",
            "email": "test@archai.io",
            "password": "testpassword123"
        }
        response = self.client.post("/api/auth/register", json=register_payload)
        self.assertEqual(response.status_code, 201)
        data = response.json()
        self.assertEqual(data["email"], "test@archai.io")
        self.assertEqual(data["name"], "Test User")
        self.assertIn("id", data)

        # 2. Login user
        login_payload = {
            "username": "test@archai.io",
            "password": "testpassword123"
        }
        response = self.client.post("/api/auth/login", data=login_payload)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn("access_token", data)
        token = data["access_token"]

        # 3. Get profile with JWT
        headers = {"Authorization": f"Bearer {token}"}
        response = self.client.get("/api/auth/me", headers=headers)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["email"], "test@archai.io")

    def test_login_invalid_credentials(self):
        login_payload = {
            "username": "wrong@archai.io",
            "password": "wrongpassword"
        }
        response = self.client.post("/api/auth/login", data=login_payload)
        self.assertEqual(response.status_code, 401)

if __name__ == "__main__":
    unittest.main()
