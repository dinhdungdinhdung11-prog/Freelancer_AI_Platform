import hmac
import hashlib
import json
import requests
import time
import uuid
from django.conf import settings

# Hàm thực hiện generate signature
def generate_signature(data, secret_key):
    # Sort data by key and join with &
    raw_signature = "&".join([f"{k}={v}" for k, v in sorted(data.items())])
    h = hmac.new(secret_key.encode('utf-8'), raw_signature.encode('utf-8'), hashlib.sha256)
    return h.hexdigest()

# Hàm thực hiện create momo payment
def create_momo_payment(amount, order_id, order_info, return_url, notify_url):
    endpoint = "https://test-payment.momo.vn/v2/gateway/api/create" # Sandbox endpoint
    
    partner_code = getattr(settings, 'MOMO_PARTNER_CODE', 'MOMO')
    access_key = getattr(settings, 'MOMO_ACCESS_KEY', '')
    secret_key = getattr(settings, 'MOMO_SECRET_KEY', '')
    
    request_id = str(uuid.uuid4())
    order_type = "captureWallet"
    extra_data = "" # Can store user_id here if needed

    payload = {
        "partnerCode": partner_code,
        "partnerName": "FreelanceAI",
        "storeId": "FreelanceAI_Store",
        "requestId": request_id,
        "amount": int(amount),
        "orderId": order_id,
        "orderInfo": order_info,
        "redirectUrl": return_url,
        "ipnUrl": notify_url,
        "lang": "vi",
        "extraData": extra_data,
        "requestType": "captureWallet",
    }

    # Data to sign (must follow MoMo's specific order)
    data_to_sign = {
        "accessKey": access_key,
        "amount": payload["amount"],
        "extraData": payload["extraData"],
        "ipnUrl": payload["ipnUrl"],
        "orderId": payload["orderId"],
        "orderInfo": payload["orderInfo"],
        "partnerCode": payload["partnerCode"],
        "redirectUrl": payload["redirectUrl"],
        "requestId": payload["requestId"],
        "requestType": payload["requestType"],
    }

    payload["signature"] = generate_signature(data_to_sign, secret_key)

    try:
        response = requests.post(endpoint, data=json.dumps(payload), headers={'Content-Type': 'application/json'})
        return response.json()
    except Exception as e:
        return {"resultCode": -1, "message": str(e)}

# Hàm thực hiện verify momo signature
def verify_momo_signature(data, secret_key):
    received_signature = data.pop('signature', None)
    # The IPN fields are specific
    fields = [
        "accessKey", "amount", "extraData", "message", "orderId", 
        "orderInfo", "orderType", "partnerCode", "requestId", 
        "responseTime", "resultCode", "transId"
    ]
    sign_data = {k: data[k] for k in fields if k in data}
    calculated_signature = generate_signature(sign_data, secret_key)
    return hmac.compare_digest(calculated_signature, received_signature)
