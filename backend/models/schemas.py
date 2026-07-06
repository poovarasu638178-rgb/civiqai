"""
CiviqAI Pydantic Schemas
All request/response models for the API
"""
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any, Literal
from datetime import datetime
from enum import Enum


# ── Enums ──────────────────────────────────────────────────────────────────────

class UseCase(str, Enum):
    DISASTER = "disaster_response"
    HEALTHCARE = "healthcare"
    ENERGY = "energy"
    SAFETY = "public_safety"
    ENVIRONMENT = "environment"
    EDUCATION = "education"
    MOBILITY = "urban_mobility"
    FOOD = "food_security"


class Severity(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class Language(str, Enum):
    EN = "en"
    HI = "hi"
    ID = "id"
    JA = "ja"


# ── Chat ───────────────────────────────────────────────────────────────────────

class ChatMessage(BaseModel):
    role: Literal["user", "assistant", "system"]
    content: str
    timestamp: Optional[datetime] = Field(default_factory=datetime.utcnow)
    metadata: Optional[Dict[str, Any]] = None


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=4000)
    session_id: str = Field(..., min_length=1)
    use_case: Optional[UseCase] = None
    language: Language = Language.EN
    history: Optional[List[ChatMessage]] = []
    include_data: bool = True
    include_map: bool = False


class DataPoint(BaseModel):
    label: str
    value: float
    unit: Optional[str] = None
    change: Optional[float] = None
    trend: Optional[Literal["up", "down", "stable"]] = None


class MapMarker(BaseModel):
    lat: float
    lng: float
    label: str
    severity: Severity = Severity.LOW
    value: Optional[float] = None


class ChartData(BaseModel):
    type: Literal["line", "area", "bar", "pie", "heatmap"]
    title: str
    labels: List[str]
    datasets: List[Dict[str, Any]]
    unit: Optional[str] = None


class ChatResponseData(BaseModel):
    metrics: Optional[List[DataPoint]] = None
    chart: Optional[ChartData] = None
    map_markers: Optional[List[MapMarker]] = None
    sql_query: Optional[str] = None
    data_source: Optional[str] = None


class StreamChunk(BaseModel):
    type: Literal["text", "data", "error", "done"]
    content: Optional[str] = None
    data: Optional[ChatResponseData] = None
    session_id: Optional[str] = None


# ── Insights ────────────────────────────────────────────────────────────────────

class InsightRequest(BaseModel):
    use_case: UseCase
    region: Optional[str] = "Global"
    time_range: Optional[str] = "last_30_days"
    language: Language = Language.EN


class InsightSection(BaseModel):
    title: str
    content: str
    chart: Optional[ChartData] = None
    severity: Optional[Severity] = None


class InsightReport(BaseModel):
    id: str
    title: str
    use_case: UseCase
    region: str
    generated_at: datetime = Field(default_factory=datetime.utcnow)
    executive_summary: str
    sections: List[InsightSection]
    recommendations: List[str]
    data_sources: List[str]
    confidence_score: float = Field(ge=0.0, le=1.0)


# ── Actions / Recommendations ──────────────────────────────────────────────────

class ActionItem(BaseModel):
    id: str
    title: str
    description: str
    use_case: UseCase
    priority: Literal["critical", "high", "medium", "low"]
    effort: Literal["immediate", "short_term", "long_term"]
    impact: float = Field(ge=0.0, le=100.0)
    stakeholders: List[str]
    estimated_cost: Optional[str] = None
    kpis: List[str]
    status: Literal["pending", "in_progress", "completed"] = "pending"
    created_at: datetime = Field(default_factory=datetime.utcnow)


class RecommendationRequest(BaseModel):
    use_case: UseCase
    context: str
    region: Optional[str] = "Global"
    budget_tier: Optional[Literal["low", "medium", "high"]] = "medium"


# ── Alerts ────────────────────────────────────────────────────────────────────

class AlertRule(BaseModel):
    id: Optional[str] = None
    name: str
    use_case: UseCase
    metric: str
    operator: Literal["gt", "lt", "gte", "lte", "eq"]
    threshold: float
    severity: Severity = Severity.MEDIUM
    notify_email: Optional[str] = None
    active: bool = True
    created_at: datetime = Field(default_factory=datetime.utcnow)


class AlertEvent(BaseModel):
    id: str
    rule_id: str
    rule_name: str
    use_case: UseCase
    metric: str
    current_value: float
    threshold: float
    severity: Severity
    message: str
    triggered_at: datetime = Field(default_factory=datetime.utcnow)
    acknowledged: bool = False


# ── Data Explorer ─────────────────────────────────────────────────────────────

class DataQuery(BaseModel):
    natural_language: str
    use_case: Optional[UseCase] = None
    max_rows: int = Field(default=100, le=1000)


class DataQueryResult(BaseModel):
    sql: str
    rows: List[Dict[str, Any]]
    total_rows: int
    columns: List[str]
    execution_time_ms: float
    data_source: str


# ── Health ────────────────────────────────────────────────────────────────────

class HealthResponse(BaseModel):
    status: str
    version: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    services: Dict[str, str]
