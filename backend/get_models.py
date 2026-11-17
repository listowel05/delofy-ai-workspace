import httpx

url = "http://127.0.0.1:8001/v1/models"
# We attach your exact Kiro proxy password to authorize the request
headers = {"Authorization": "Bearer 152hsnKSHSNS8292Hsksjsnsj527SNsms7838"}

response = httpx.get(url, headers=headers)
data = response.json()

print("\n--- YOUR AUTHORIZED MODELS ---")
for model in data.get("data", []):
    print(model["id"])
print("------------------------------\n")