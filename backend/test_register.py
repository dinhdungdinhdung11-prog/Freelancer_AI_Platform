import requests

url = "http://127.0.0.1:8000/api/auth/register/"
data = {
    "username": "test3@example.com",
    "email": "test3@example.com",
    "password": "password123",
    "full_name": "Test User",
    "role": "FREELANCER"
}

r1 = requests.post(url, json=data)
print("First register:", r1.status_code, r1.text)

r2 = requests.post(url, json=data)
print("Second register:", r2.status_code, r2.text)
