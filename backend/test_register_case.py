import requests
import sys
import io

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

url = "http://127.0.0.1:8000/api/auth/register/"
data1 = {
    "username": "case@example.com",
    "email": "case@example.com",
    "password": "password123",
    "full_name": "Test User",
    "role": "FREELANCER"
}
data2 = {
    "username": "Case@example.com",
    "email": "Case@example.com",
    "password": "password123",
    "full_name": "Test User",
    "role": "FREELANCER"
}

r1 = requests.post(url, json=data1)
print("First register:", r1.status_code, r1.text)

r2 = requests.post(url, json=data2)
print("Second register:", r2.status_code, r2.text)
