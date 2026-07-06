"""
CiviqAI Alerts Router
In-memory alert rules and triggered alert events management.
"""
import uuid
from typing import List, Optional
from fastapi import APIRouter, HTTPException
import structlog

from models.schemas import AlertRule, AlertEvent, UseCase, Severity

logger = structlog.get_logger()
router = APIRouter(prefix="/api/alerts", tags=["Alerts"])

# In-memory store (replace with DB in production)
_alert_rules: dict[str, AlertRule] = {}
_alert_events: dict[str, AlertEvent] = {}

# Seed default rules
def _seed_defaults():
    defaults = [
        AlertRule(id=str(uuid.uuid4()), name="High AQI Alert", use_case=UseCase.ENVIRONMENT,
                  metric="pm25", operator="gt", threshold=150.0, severity=Severity.HIGH),
        AlertRule(id=str(uuid.uuid4()), name="COVID Spike", use_case=UseCase.HEALTHCARE,
                  metric="new_confirmed", operator="gt", threshold=10000.0, severity=Severity.HIGH),
        AlertRule(id=str(uuid.uuid4()), name="Grid Overload", use_case=UseCase.ENERGY,
                  metric="grid_load_pct", operator="gt", threshold=90.0, severity=Severity.CRITICAL),
        AlertRule(id=str(uuid.uuid4()), name="Flood Risk", use_case=UseCase.DISASTER,
                  metric="river_level_pct", operator="gt", threshold=80.0, severity=Severity.CRITICAL),
    ]
    for r in defaults:
        _alert_rules[r.id] = r

    # Seed some triggered events
    for rule in list(_alert_rules.values())[:3]:
        import random
        event = AlertEvent(
            id=str(uuid.uuid4()),
            rule_id=rule.id,
            rule_name=rule.name,
            use_case=rule.use_case,
            metric=rule.metric,
            current_value=rule.threshold * random.uniform(1.05, 1.5),
            threshold=rule.threshold,
            severity=rule.severity,
            message=f"{rule.name}: threshold exceeded. Immediate attention required.",
        )
        _alert_events[event.id] = event

_seed_defaults()


@router.get("/rules", response_model=List[AlertRule])
async def list_rules():
    """List all alert rules."""
    return list(_alert_rules.values())


@router.post("/rules", response_model=AlertRule)
async def create_rule(rule: AlertRule):
    """Create a new alert rule."""
    rule.id = str(uuid.uuid4())
    _alert_rules[rule.id] = rule
    return rule


@router.delete("/rules/{rule_id}")
async def delete_rule(rule_id: str):
    """Delete an alert rule."""
    if rule_id not in _alert_rules:
        raise HTTPException(status_code=404, detail="Rule not found")
    del _alert_rules[rule_id]
    return {"deleted": rule_id}


@router.get("/events", response_model=List[AlertEvent])
async def list_events(
    acknowledged: Optional[bool] = None,
    severity: Optional[Severity] = None,
):
    """List triggered alert events."""
    events = list(_alert_events.values())
    if acknowledged is not None:
        events = [e for e in events if e.acknowledged == acknowledged]
    if severity:
        events = [e for e in events if e.severity == severity]
    events.sort(key=lambda e: e.triggered_at, reverse=True)
    return events


@router.patch("/events/{event_id}/acknowledge")
async def acknowledge_event(event_id: str):
    """Acknowledge an alert event."""
    if event_id not in _alert_events:
        raise HTTPException(status_code=404, detail="Event not found")
    _alert_events[event_id].acknowledged = True
    return {"acknowledged": event_id}


@router.get("/summary")
async def alerts_summary():
    """Get alert counts by severity."""
    events = list(_alert_events.values())
    unacked = [e for e in events if not e.acknowledged]
    return {
        "total_rules": len(_alert_rules),
        "total_events": len(events),
        "unacknowledged": len(unacked),
        "by_severity": {
            "critical": sum(1 for e in unacked if e.severity == Severity.CRITICAL),
            "high": sum(1 for e in unacked if e.severity == Severity.HIGH),
            "medium": sum(1 for e in unacked if e.severity == Severity.MEDIUM),
            "low": sum(1 for e in unacked if e.severity == Severity.LOW),
        },
    }
