import base64
import os
from decimal import Decimal
from pathlib import Path
from typing import Literal
from urllib.parse import urlparse
from uuid import uuid4

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# Load backend/.env if present without ever exposing its contents.
load_dotenv(Path(__file__).resolve().parent / ".env")
load_dotenv()

CLIENT_ID = os.getenv("PAYPAL_CLIENT_ID")
CLIENT_SECRET = os.getenv("PAYPAL_CLIENT_SECRET")
PAYPAL_BASE_URL = os.getenv(
    "PAYPAL_BASE_URL",
    "https://api-m.sandbox.paypal.com",
).rstrip("/")
PAYPAL_SANDBOX_RECIPIENT_EMAIL = os.getenv("PAYPAL_SANDBOX_RECIPIENT_EMAIL")

app = FastAPI(title="Company Payments Sandbox POC")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

# Fixed fictional demo payment. The browser cannot set or override its amount.
DEMO_AMOUNT = Decimal("10.00")
DEMO_CURRENCY = "USD"

DEMO_REQUESTS: dict[str, dict[str, str]] = {
    "req-payroll-1": {
        "category": "Payroll",
        "reference_id": "DEMO-PAY-101",
        "description": "Fictional payroll payout - Clara Vance (DEMO-EMP-101)",
    },
    "req-payroll-2": {
        "category": "Payroll",
        "reference_id": "DEMO-PAY-102",
        "description": "Fictional payroll payout - Marcus Holloway (DEMO-EMP-102)",
    },
    "req-software-1": {
        "category": "Business Software",
        "reference_id": "DEMO-SW-201",
        "description": "Nimbus Cloud API (Demo Plan)",
    },
    "req-software-2": {
        "category": "Business Software",
        "reference_id": "DEMO-SW-202",
        "description": "Atlas Team Workspace (Demo)",
    },
    "req-training-1": {
        "category": "Training & Certifications",
        "reference_id": "DEMO-TRN-301",
        "description": "Cloud Security Fundamentals (Demo Course)",
    },
    "req-training-2": {
        "category": "Training & Certifications",
        "reference_id": "DEMO-TRN-302",
        "description": "Accessible UI Certification Exam (Demo)",
    },
}

CHECKOUT_CATEGORIES = {"Business Software", "Training & Certifications"}


class OrderCreateRequest(BaseModel):
    request_id: str
    return_url: str | None = None
    cancel_url: str | None = None


class PayoutCreateRequest(BaseModel):
    request_id: str


def _validate_local_redirect_url(url: str | None, fallback: str) -> str:
    if not url:
        return fallback
    parsed = urlparse(url)
    if parsed.scheme in {"http", "https"} and parsed.hostname in {"localhost", "127.0.0.1"}:
        return url
    raise HTTPException(status_code=400, detail="Invalid redirect URL.")


def _normalize_payout_status(
    batch_status: str | None,
    item_status: str | None = None,
    *,
    is_initial: bool = False,
) -> Literal["submitted", "pending", "completed", "failed"]:
    batch = (batch_status or "").upper()
    item = (item_status or "").upper()

    if item in {"FAILED", "DENIED", "RETURNED", "BLOCKED", "REFUNDED"} or batch in {
        "DENIED",
        "CANCELED",
    }:
        return "failed"

    if item == "SUCCESS" or (not is_initial and batch == "SUCCESS" and not item):
        return "completed"

    if is_initial and batch in {"PENDING", "PROCESSING", "SUCCESS"}:
        return "submitted"

    return "pending"


def _paypal_error_detail(fallback: str, response: httpx.Response) -> str:
    try:
        data = response.json()
    except ValueError:
        return f"{fallback} (HTTP {response.status_code})"

    name = data.get("name")
    message = data.get("message")
    if name and message:
        return f"{fallback} [{name}: {message}]"
    if message:
        return f"{fallback} [{message}]"
    return f"{fallback} (HTTP {response.status_code})"


async def get_access_token() -> str:
    if not CLIENT_ID or not CLIENT_SECRET:
        raise HTTPException(
            status_code=500,
            detail="Sandbox credentials are missing from the backend .env file.",
        )

    credentials = base64.b64encode(
        f"{CLIENT_ID}:{CLIENT_SECRET}".encode()
    ).decode()

    async with httpx.AsyncClient(timeout=20) as client:
        response = await client.post(
            f"{PAYPAL_BASE_URL}/v1/oauth2/token",
            headers={
                "Authorization": f"Basic {credentials}",
                "Content-Type": "application/x-www-form-urlencoded",
            },
            data={"grant_type": "client_credentials"},
        )

    if response.is_error:
        # Do not return credentials or raw PayPal errors to the browser.
        raise HTTPException(
            status_code=502,
            detail="Could not authenticate with PayPal Sandbox. Check backend configuration.",
        )

    return response.json()["access_token"]


@app.get("/api/health")
async def health():
    return {
        "status": "ok",
        "mode": "sandbox",
        "credentials_configured": bool(CLIENT_ID and CLIENT_SECRET),
        "payout_recipient_configured": bool(PAYPAL_SANDBOX_RECIPIENT_EMAIL),
    }


@app.post("/api/payments/paypal/payouts")
async def create_payout(body: PayoutCreateRequest):
    demo_item = DEMO_REQUESTS.get(body.request_id)
    if not demo_item or demo_item["category"] != "Payroll":
        raise HTTPException(
            status_code=400,
            detail="Payouts are only supported for Payroll demo requests.",
        )

    if not PAYPAL_SANDBOX_RECIPIENT_EMAIL:
        raise HTTPException(
            status_code=500,
            detail="PAYPAL_SANDBOX_RECIPIENT_EMAIL is not configured in the backend .env file.",
        )

    token = await get_access_token()
    unique_suffix = uuid4().hex[:10]
    sender_batch_id = f"{demo_item['reference_id']}-{unique_suffix}"

    payload = {
        "sender_batch_header": {
            "sender_batch_id": sender_batch_id,
            "email_subject": f"Northstar Demo Payroll Payout ({demo_item['reference_id']})",
            "email_message": "Sandbox demo payroll payout.",
        },
        "items": [
            {
                "recipient_type": "EMAIL",
                "amount": {
                    "value": str(DEMO_AMOUNT),
                    "currency": DEMO_CURRENCY,
                },
                "note": demo_item["description"],
                "sender_item_id": f"ITEM-{sender_batch_id}",
                "receiver": PAYPAL_SANDBOX_RECIPIENT_EMAIL,
            }
        ],
    }

    async with httpx.AsyncClient(timeout=20) as client:
        response = await client.post(
            f"{PAYPAL_BASE_URL}/v1/payments/payouts",
            headers={
                "Authorization": f"Bearer {token}",
                "Content-Type": "application/json",
            },
            json=payload,
        )

    if response.is_error:
        raise HTTPException(
            status_code=502,
            detail=_paypal_error_detail(
                "PayPal Sandbox could not submit the payout.", response
            ),
        )

    data = response.json()
    batch_header = data.get("batch_header", {})
    payout_batch_id = batch_header.get("payout_batch_id")
    batch_status = batch_header.get("batch_status", "PENDING")
    normalized = _normalize_payout_status(batch_status, is_initial=True)

    return {
        "payout_batch_id": payout_batch_id,
        "batch_status": batch_status,
        "item_status": None,
        "status": normalized,
        "message": "Payout submitted to PayPal Sandbox. Check status to track completion.",
    }


@app.get("/api/payments/paypal/payouts/{payout_batch_id}")
async def get_payout_status(payout_batch_id: str):
    token = await get_access_token()

    async with httpx.AsyncClient(timeout=20) as client:
        response = await client.get(
            f"{PAYPAL_BASE_URL}/v1/payments/payouts/{payout_batch_id}",
            headers={
                "Authorization": f"Bearer {token}",
                "Content-Type": "application/json",
            },
        )

    if response.is_error:
        raise HTTPException(
            status_code=502,
            detail=_paypal_error_detail(
                "PayPal Sandbox could not retrieve payout status.", response
            ),
        )

    data = response.json()
    batch_header = data.get("batch_header", {})
    batch_status = batch_header.get("batch_status")
    items = data.get("items") or []
    first_item = items[0] if items else {}
    item_status = first_item.get("transaction_status")

    normalized = _normalize_payout_status(
        batch_status, item_status, is_initial=False
    )

    if normalized == "completed":
        message = "PayPal Sandbox confirmed the payout completed."
    elif normalized == "failed":
        message = "PayPal Sandbox reported that the payout did not succeed."
    else:
        message = "PayPal Sandbox is still processing this payout."

    return {
        "payout_batch_id": batch_header.get("payout_batch_id", payout_batch_id),
        "batch_status": batch_status,
        "item_status": item_status,
        "status": normalized,
        "message": message,
    }


@app.post("/api/payments/paypal/orders")
async def create_order(body: OrderCreateRequest):
    demo_item = DEMO_REQUESTS.get(body.request_id)
    if not demo_item or demo_item["category"] not in CHECKOUT_CATEGORIES:
        raise HTTPException(
            status_code=400,
            detail="PayPal Checkout orders are only supported for Business Software and Training & Certifications requests.",
        )

    return_url = _validate_local_redirect_url(
        body.return_url, "http://localhost:3000/?paypal_status=return"
    )
    cancel_url = _validate_local_redirect_url(
        body.cancel_url, "http://localhost:3000/?paypal_status=cancel"
    )

    token = await get_access_token()

    payload = {
        "intent": "CAPTURE",
        "purchase_units": [
            {
                "reference_id": demo_item["reference_id"],
                "description": demo_item["description"],
                "amount": {
                    "currency_code": DEMO_CURRENCY,
                    "value": str(DEMO_AMOUNT),
                },
            }
        ],
        "application_context": {
            "return_url": return_url,
            "cancel_url": cancel_url,
            "user_action": "PAY_NOW",
        },
    }

    async with httpx.AsyncClient(timeout=20) as client:
        response = await client.post(
            f"{PAYPAL_BASE_URL}/v2/checkout/orders",
            headers={
                "Authorization": f"Bearer {token}",
                "Content-Type": "application/json",
            },
            json=payload,
        )

    if response.is_error:
        raise HTTPException(
            status_code=502,
            detail=_paypal_error_detail(
                "PayPal Sandbox could not create the order.", response
            ),
        )

    data = response.json()
    approve_url = next(
        (
            link.get("href")
            for link in data.get("links", [])
            if link.get("rel") == "approve"
        ),
        None,
    )

    if not approve_url:
        raise HTTPException(
            status_code=502,
            detail="PayPal Sandbox did not return a checkout approval link.",
        )

    return {
        "id": data["id"],
        "status": data["status"],
        "approve_url": approve_url,
    }


@app.post("/api/payments/paypal/orders/{order_id}/capture")
async def capture_order(order_id: str):
    token = await get_access_token()

    async with httpx.AsyncClient(timeout=20) as client:
        response = await client.post(
            f"{PAYPAL_BASE_URL}/v2/checkout/orders/{order_id}/capture",
            headers={
                "Authorization": f"Bearer {token}",
                "Content-Type": "application/json",
            },
        )

    if response.is_error:
        raise HTTPException(
            status_code=502,
            detail=_paypal_error_detail(
                "PayPal Sandbox could not capture the order.", response
            ),
        )

    data = response.json()
    status = data.get("status")

    return {
        "id": data.get("id"),
        "status": status,
        "message": (
            "Sandbox payment captured."
            if status == "COMPLETED"
            else "Capture is not complete."
        ),
    }
