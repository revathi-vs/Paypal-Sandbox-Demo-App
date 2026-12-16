import asyncio
import base64
import json
import os
from contextlib import asynccontextmanager
from decimal import Decimal
from pathlib import Path
from typing import Literal
from urllib.parse import urlparse
from uuid import uuid4

import httpx
from aiokafka import AIOKafkaConsumer, AIOKafkaProducer, TopicPartition
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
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
PAYPAL_WEBHOOK_ID = os.getenv("PAYPAL_WEBHOOK_ID")
KAFKA_BOOTSTRAP_SERVERS = os.getenv("KAFKA_BOOTSTRAP_SERVERS", "localhost:9092")
KAFKA_WEBHOOK_TOPIC = os.getenv("KAFKA_WEBHOOK_TOPIC", "paypal.webhook.events")

kafka_producer: AIOKafkaProducer | None = None


@asynccontextmanager
async def lifespan(_: FastAPI):
    global kafka_producer
    producer = AIOKafkaProducer(
        bootstrap_servers=KAFKA_BOOTSTRAP_SERVERS,
        request_timeout_ms=3000,
    )
    try:
        await asyncio.wait_for(producer.start(), timeout=3.0)
        kafka_producer = producer
    except Exception:
        # Keep non-webhook endpoints running even if local Kafka is stopped.
        try:
            await asyncio.wait_for(producer.stop(), timeout=1.0)
        except Exception:
            pass
        kafka_producer = None
    try:
        yield
    finally:
        if kafka_producer is not None:
            await kafka_producer.stop()
            kafka_producer = None


app = FastAPI(title="Company Payments Sandbox POC", lifespan=lifespan)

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
        "webhook_configured": bool(PAYPAL_WEBHOOK_ID),
        "kafka_connected": kafka_producer is not None,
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


async def _verify_paypal_webhook_signature(
    request: Request, event_body: dict
) -> bool:
    required_headers = {
        "auth_algo": request.headers.get("PAYPAL-AUTH-ALGO"),
        "cert_url": request.headers.get("PAYPAL-CERT-URL"),
        "transmission_id": request.headers.get("PAYPAL-TRANSMISSION-ID"),
        "transmission_sig": request.headers.get("PAYPAL-TRANSMISSION-SIG"),
        "transmission_time": request.headers.get("PAYPAL-TRANSMISSION-TIME"),
    }
    if any(not value for value in required_headers.values()):
        return False

    token = await get_access_token()
    verify_payload = {
        **required_headers,
        "webhook_id": PAYPAL_WEBHOOK_ID,
        "webhook_event": event_body,
    }

    async with httpx.AsyncClient(timeout=20) as client:
        response = await client.post(
            f"{PAYPAL_BASE_URL}/v1/notifications/verify-webhook-signature",
            headers={
                "Authorization": f"Bearer {token}",
                "Content-Type": "application/json",
            },
            json=verify_payload,
        )

    if response.is_error:
        raise HTTPException(
            status_code=502,
            detail="PayPal Sandbox could not verify the webhook signature.",
        )

    return response.json().get("verification_status") == "SUCCESS"


@app.post("/")
@app.post("/api/webhooks/paypal")
async def receive_paypal_webhook(request: Request):
    if not PAYPAL_WEBHOOK_ID:
        raise HTTPException(
            status_code=500,
            detail="PAYPAL_WEBHOOK_ID is not configured in the backend .env file.",
        )

    try:
        event_body = await request.json()
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="Invalid JSON payload.") from exc

    if not isinstance(event_body, dict):
        raise HTTPException(status_code=400, detail="Webhook body must be a JSON object.")

    is_valid = await _verify_paypal_webhook_signature(request, event_body)
    if not is_valid:
        raise HTTPException(
            status_code=401,
            detail="PayPal webhook signature verification failed.",
        )

    if kafka_producer is None:
        raise HTTPException(
            status_code=503,
            detail="Kafka producer is not connected. Ensure the local Kafka broker is running on localhost:9092.",
        )

    event_id = event_body.get("id")
    event_type = event_body.get("event_type")
    key_bytes = str(event_id).encode("utf-8") if event_id else None
    value_bytes = json.dumps(event_body).encode("utf-8")

    record = await kafka_producer.send_and_wait(
        KAFKA_WEBHOOK_TOPIC, value=value_bytes, key=key_bytes
    )
    print(
        f"[KAFKA PUBLISHED] topic={KAFKA_WEBHOOK_TOPIC} event_type={event_type} event_id={event_id} partition={record.partition} offset={record.offset}"
    )

    return {
        "status": "published",
        "topic": KAFKA_WEBHOOK_TOPIC,
        "event_id": event_id,
        "event_type": event_type,
        "partition": record.partition,
        "offset": record.offset,
    }


@app.get("/api/webhooks/kafka-events")
async def list_kafka_webhook_events(limit: int = 20):
    safe_limit = max(1, min(limit, 50))
    consumer = AIOKafkaConsumer(
        bootstrap_servers=KAFKA_BOOTSTRAP_SERVERS,
        group_id=None,
        enable_auto_commit=False,
    )

    try:
        await asyncio.wait_for(consumer.start(), timeout=3.0)
    except Exception as exc:
        try:
            await asyncio.wait_for(consumer.stop(), timeout=1.0)
        except Exception:
            pass
        raise HTTPException(
            status_code=503,
            detail="Kafka broker is not reachable on localhost:9092.",
        ) from exc

    try:
        partitions = consumer.partitions_for_topic(KAFKA_WEBHOOK_TOPIC)
        if not partitions:
            return {"topic": KAFKA_WEBHOOK_TOPIC, "events": []}

        tps = [TopicPartition(KAFKA_WEBHOOK_TOPIC, p) for p in sorted(partitions)]
        consumer.assign(tps)

        beginning_offsets = await consumer.beginning_offsets(tps)
        end_offsets = await consumer.end_offsets(tps)

        has_messages = False
        for tp in tps:
            start = max(beginning_offsets[tp], end_offsets[tp] - safe_limit)
            consumer.seek(tp, start)
            if end_offsets[tp] > start:
                has_messages = True

        if not has_messages:
            return {"topic": KAFKA_WEBHOOK_TOPIC, "events": []}

        records_by_tp = await consumer.getmany(timeout_ms=1000, max_records=safe_limit)
        events: list[dict] = []
        for records in records_by_tp.values():
            for record in records:
                try:
                    payload = json.loads(record.value.decode("utf-8"))
                except (UnicodeDecodeError, json.JSONDecodeError):
                    payload = {"raw": record.value.decode("utf-8", errors="replace")}

                resource = payload.get("resource") if isinstance(payload, dict) else None
                events.append(
                    {
                        "partition": record.partition,
                        "offset": record.offset,
                        "timestamp": record.timestamp,
                        "eventId": payload.get("id") if isinstance(payload, dict) else None,
                        "eventType": payload.get("event_type") if isinstance(payload, dict) else None,
                        "createTime": payload.get("create_time") if isinstance(payload, dict) else None,
                        "summary": payload.get("summary") if isinstance(payload, dict) else None,
                        "resourceId": resource.get("id") if isinstance(resource, dict) else None,
                        "resourceStatus": resource.get("status") if isinstance(resource, dict) else None,
                        "payload": payload,
                    }
                )

        events.sort(key=lambda item: (item["timestamp"], item["offset"]), reverse=True)
        return {"topic": KAFKA_WEBHOOK_TOPIC, "events": events[:safe_limit]}
    finally:
        try:
            await consumer.stop()
        except BaseException:
            pass
