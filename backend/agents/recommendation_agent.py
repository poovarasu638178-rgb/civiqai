"""
CiviqAI RecommendationAgent
Generates prioritized action items from AI analysis.
"""
import uuid
import json
from typing import List, Optional
import structlog

from services.gemini_service import gemini_service
from models.schemas import ActionItem, UseCase, RecommendationRequest

logger = structlog.get_logger()


RECOMMENDATION_PROMPT = """You are CiviqAI's Recommendation Engine. Generate 5-8 specific, prioritized action items.

Context:
- Use case: {use_case}
- Region: {region}
- Situation: {context}
- Budget tier: {budget_tier}

For each action item, provide:
- title: Short action title (5-8 words)
- description: Detailed 2-3 sentence description
- priority: critical|high|medium|low
- effort: immediate|short_term|long_term
- impact: Score 0-100 (how much impact this will have)
- stakeholders: List of responsible parties
- estimated_cost: Budget estimate string
- kpis: List of 2-3 measurable KPIs

Return ONLY valid JSON array of action objects.
"""


# Pre-built recommendations for each use case
STATIC_RECOMMENDATIONS = {
    "disaster_response": [
        {
            "title": "Activate Emergency Response Network",
            "description": "Deploy 500+ pre-trained emergency responders to identified high-risk flood zones. Coordinate with local fire departments, police, and medical teams. Establish unified command center within 2 hours.",
            "priority": "critical",
            "effort": "immediate",
            "impact": 95,
            "stakeholders": ["Emergency Management Agency", "Military", "Red Cross", "Local Police"],
            "estimated_cost": "$2.5M - $5M",
            "kpis": ["Response time < 30 min", "Coverage > 95%", "Evacuation rate > 80%"],
        },
        {
            "title": "Deploy Early Warning SMS Network",
            "description": "Implement mass SMS alert system reaching 2M+ residents in flood-prone areas. Partner with telecom operators for priority routing. Include multilingual alerts.",
            "priority": "critical",
            "effort": "immediate",
            "impact": 88,
            "stakeholders": ["Telecom Providers", "Government IT", "NDMA"],
            "estimated_cost": "$150K - $300K",
            "kpis": ["Alert delivery > 95%", "Response rate > 60%", "False positive < 5%"],
        },
        {
            "title": "Pre-Position Relief Supply Depots",
            "description": "Stock 15 strategic warehouses with 30-day emergency supplies. Ensure road access and helicopter landing zones. Include food, water, medicine, and shelter materials.",
            "priority": "high",
            "effort": "immediate",
            "impact": 82,
            "stakeholders": ["Logistics Corps", "NGOs", "World Food Programme"],
            "estimated_cost": "$5M - $12M",
            "kpis": ["Supply coverage 100%", "Access time < 2hrs", "Spoilage < 2%"],
        },
        {
            "title": "Infrastructure Vulnerability Assessment",
            "description": "Conduct rapid structural assessment of 200+ bridges, roads, and critical facilities. Prioritize evacuation routes. Commission emergency repairs for critical vulnerabilities.",
            "priority": "high",
            "effort": "short_term",
            "impact": 76,
            "stakeholders": ["Public Works", "Transport Authority", "Engineering Corps"],
            "estimated_cost": "$800K - $2M",
            "kpis": ["Assessment coverage 100%", "Critical repairs done in 72hrs", "Evacuation routes secured"],
        },
        {
            "title": "Community Resilience Training Program",
            "description": "Train 50,000+ community volunteers in first aid, evacuation procedures, and emergency communication. Establish neighborhood emergency response teams.",
            "priority": "medium",
            "effort": "short_term",
            "impact": 68,
            "stakeholders": ["Civil Defense", "Community Leaders", "NGOs"],
            "estimated_cost": "$400K - $1M",
            "kpis": ["Volunteers trained > 50K", "Coverage per zone > 200", "Skills retention > 80%"],
        },
    ],
    "healthcare": [
        {
            "title": "Surge Capacity Activation Protocol",
            "description": "Immediately activate 30% surge capacity in 45 district hospitals. Convert conference rooms and hallways to temporary wards. Deploy field hospitals in high-incidence zones.",
            "priority": "critical",
            "effort": "immediate",
            "impact": 93,
            "stakeholders": ["Ministry of Health", "Hospital Administration", "WHO"],
            "estimated_cost": "$3M - $8M",
            "kpis": ["Bed capacity +30%", "ICU availability > 20%", "Patient wait time < 4hrs"],
        },
        {
            "title": "Accelerated Vaccination Campaign",
            "description": "Launch district-level vaccination drives targeting 15M+ unvaccinated individuals. Deploy mobile vaccination units to remote areas. Implement digital tracking system.",
            "priority": "high",
            "effort": "immediate",
            "impact": 87,
            "stakeholders": ["Public Health Dept", "Pharma Partners", "NGOs"],
            "estimated_cost": "$25M - $60M",
            "kpis": ["Vaccination rate > 80%", "Coverage in rural areas > 70%", "Adverse events < 0.1%"],
        },
        {
            "title": "Contact Tracing Digital System",
            "description": "Deploy AI-powered contact tracing app with 48-hour notification capability. Integrate with health department databases. Provide language support for 8 regional languages.",
            "priority": "high",
            "effort": "short_term",
            "impact": 79,
            "stakeholders": ["Health IT", "Epidemiology Dept", "Telecom"],
            "estimated_cost": "$500K - $1.5M",
            "kpis": ["App adoption > 40%", "Trace completion > 75%", "Notification time < 24hrs"],
        },
    ],
    "energy": [
        {
            "title": "Smart Grid Load Balancing Deployment",
            "description": "Install AI-powered load balancers in top 50 high-demand zones. Implement demand response programs with industrial consumers. Reduce peak load by 15-20%.",
            "priority": "critical",
            "effort": "immediate",
            "impact": 91,
            "stakeholders": ["Power Grid Corp", "Industrial Associations", "Regulators"],
            "estimated_cost": "$18M - $45M",
            "kpis": ["Peak load reduction 15%", "Outage frequency -40%", "Grid efficiency +12%"],
        },
        {
            "title": "Renewable Energy Fast-Track Program",
            "description": "Accelerate solar and wind installations across 200 MW capacity. Expedite permitting processes. Offer subsidized rooftop solar for residential and commercial buildings.",
            "priority": "high",
            "effort": "short_term",
            "impact": 83,
            "stakeholders": ["Energy Ministry", "Solar Industry", "Banks"],
            "estimated_cost": "$120M - $300M",
            "kpis": ["Renewables share +8%", "200MW commissioned", "200K households covered"],
        },
    ],
    "environment": [
        {
            "title": "AQI Emergency Alert & Restriction System",
            "description": "Activate mandatory vehicle restrictions in 18 high-AQI zones. Issue health advisories to 4M+ residents. Halt construction activity until AQI drops below 150.",
            "priority": "critical",
            "effort": "immediate",
            "impact": 89,
            "stakeholders": ["Pollution Control Board", "Traffic Police", "Health Dept"],
            "estimated_cost": "$200K - $500K",
            "kpis": ["AQI reduction 20%", "Alert reach 95%", "Compliance rate > 80%"],
        },
        {
            "title": "Industrial Emission Monitoring Network",
            "description": "Install real-time emission sensors at 300+ industrial facilities. Integrate with automated penalty system for violations. Publish data on public dashboard.",
            "priority": "high",
            "effort": "short_term",
            "impact": 78,
            "stakeholders": ["Pollution Control", "Industry Associations", "Tech Partners"],
            "estimated_cost": "$5M - $12M",
            "kpis": ["Facilities monitored 100%", "Violation detection < 1hr", "Emissions reduced 15%"],
        },
    ],
    "public_safety": [
        {
            "title": "Predictive Patrol Deployment System",
            "description": "Deploy AI-driven patrol scheduling based on crime hotspot predictions. Increase police presence 40% in identified high-risk zones during peak hours. Integrate CCTV analytics.",
            "priority": "high",
            "effort": "immediate",
            "impact": 86,
            "stakeholders": ["Police Department", "City Administration", "Tech Partners"],
            "estimated_cost": "$2M - $5M",
            "kpis": ["Crime rate -15%", "Response time -25%", "Coverage +40% in hotspots"],
        },
    ],
    "education": [
        {
            "title": "At-Risk Student Intervention Program",
            "description": "Identify 50,000+ at-risk students using dropout prediction model. Assign dedicated counselors. Provide financial aid, tutoring, and family support services.",
            "priority": "high",
            "effort": "immediate",
            "impact": 84,
            "stakeholders": ["Education Dept", "NGOs", "Counselors"],
            "estimated_cost": "$3M - $7M",
            "kpis": ["Dropout rate -30%", "Attendance +15%", "Grade retention > 85%"],
        },
    ],
    "urban_mobility": [
        {
            "title": "Smart Traffic Signal Optimization",
            "description": "Upgrade 500+ intersections with AI-adaptive traffic signals. Reduce average commute time by 18%. Integrate real-time data from traffic sensors, GPS feeds, and transit systems.",
            "priority": "high",
            "effort": "short_term",
            "impact": 81,
            "stakeholders": ["Traffic Authority", "Smart City Corp", "Tech Vendors"],
            "estimated_cost": "$15M - $35M",
            "kpis": ["Commute time -18%", "Congestion index -25%", "Emissions -12%"],
        },
    ],
    "food_security": [
        {
            "title": "Emergency Food Distribution Network",
            "description": "Activate 200 food distribution centers serving 5M+ food-insecure residents. Partner with food banks, farms, and logistics providers. Implement digital voucher system.",
            "priority": "critical",
            "effort": "immediate",
            "impact": 94,
            "stakeholders": ["Food Ministry", "WFP", "Local NGOs", "Retailers"],
            "estimated_cost": "$20M - $50M",
            "kpis": ["Beneficiaries 5M+", "Meal gap coverage > 90%", "Waste < 5%"],
        },
    ],
}


class RecommendationAgent:
    """Agent that generates prioritized action recommendations."""

    async def generate(
        self,
        request: RecommendationRequest,
    ) -> List[ActionItem]:
        """Generate recommendations. Uses static first, enriches with Gemini."""

        # Get pre-built recommendations for use case
        static = STATIC_RECOMMENDATIONS.get(
            request.use_case.value,
            STATIC_RECOMMENDATIONS["disaster_response"],
        )

        # Try to enhance with Gemini (optional — falls back gracefully)
        is_custom = not request.context.startswith("General ")
        try:
            extra = await self._generate_with_gemini(request)
            combined = extra if (is_custom and extra) else static + extra
        except Exception as e:
            logger.warning("recommendation_gemini_failed", error=str(e))
            combined = static if not is_custom else []

        # Convert to ActionItem models, add unique IDs
        items = []
        for i, rec in enumerate(combined[:8]):
            items.append(ActionItem(
                id=str(uuid.uuid4()),
                title=rec.get("title", f"Action {i+1}"),
                description=rec.get("description", ""),
                use_case=request.use_case,
                priority=rec.get("priority", "medium"),
                effort=rec.get("effort", "short_term"),
                impact=float(rec.get("impact", 70)),
                stakeholders=rec.get("stakeholders", []),
                estimated_cost=rec.get("estimated_cost"),
                kpis=rec.get("kpis", []),
            ))

        # Sort by priority then impact
        priority_order = {"critical": 0, "high": 1, "medium": 2, "low": 3}
        items.sort(key=lambda x: (priority_order.get(x.priority, 99), -x.impact))
        return items

    async def _generate_with_gemini(
        self, request: RecommendationRequest
    ) -> list:
        """Attempt to get additional recommendations from Gemini."""
        prompt = RECOMMENDATION_PROMPT.format(
            use_case=request.use_case.value,
            region=request.region or "Global",
            context=request.context,
            budget_tier=request.budget_tier or "medium",
        )
        raw = await gemini_service.generate_json(
            prompt=prompt,
            schema_description='[{"title": "...", "description": "...", "priority": "...", "effort": "...", "impact": 80, "stakeholders": [...], "estimated_cost": "...", "kpis": [...]}]',
            use_case=request.use_case.value,
        )
        import json
        parsed = json.loads(raw)
        return parsed if isinstance(parsed, list) else []


# Singleton
recommendation_agent = RecommendationAgent()
