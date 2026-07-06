"""
CiviqAI Export Router
PDF report generation using ReportLab.
"""
import io
import uuid
from datetime import datetime
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
import structlog
import re

from models.schemas import InsightRequest
from agents.insight_agent import insight_agent
from agents.data_agent import data_agent

logger = structlog.get_logger()
router = APIRouter(prefix="/api/export", tags=["Export"])

def _clean_markdown(text: str) -> str:
    if not text:
        return ""
    # Strip headers
    text = re.sub(r'^#{1,6}\s+', '', text, flags=re.MULTILINE)
    # Strip bold/italic with *, _
    text = re.sub(r'(\*\*|__|\*|_)(.*?)\1', r'\2', text)
    # Strip triple asterisks
    text = re.sub(r'\*\*\*(.*?)\*\*\*', r'\1', text)
    # Remove any remaining stray asterisks
    text = text.replace('**', '')
    return text.strip()

@router.post("/pdf")
async def export_pdf(request: InsightRequest):
    """Generate and return a PDF report for a use case."""
    try:
        # Generate the insight report
        result = await data_agent.execute(
            natural_language=f"Get key data for {request.use_case.value}",
            use_case=request.use_case.value,
            max_rows=30,
        )
        report = await insight_agent.generate_full_report(
            use_case=request.use_case,
            region=request.region,
            time_range=request.time_range,
            language=request.language,
            data_rows=result.rows,
        )

        # Build PDF with ReportLab
        pdf_buffer = _build_pdf(report)

        filename = f"civiqai_{request.use_case.value}_{datetime.utcnow().strftime('%Y%m%d')}.pdf"
        return StreamingResponse(
            io.BytesIO(pdf_buffer),
            media_type="application/pdf",
            headers={"Content-Disposition": f'attachment; filename="{filename}"'},
        )
    except Exception as e:
        logger.error("pdf_export_error", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))


def _build_pdf(report) -> bytes:
    """Build a styled PDF from an InsightReport."""
    try:
        from reportlab.lib.pagesizes import letter, A4
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib.units import inch, mm
        from reportlab.lib import colors
        from reportlab.platypus import (
            SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
        )

        buffer = io.BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=A4,
            rightMargin=20*mm,
            leftMargin=20*mm,
            topMargin=20*mm,
            bottomMargin=20*mm,
        )

        styles = getSampleStyleSheet()
        CYAN = colors.HexColor("#06b6d4")
        DARK = colors.HexColor("#0f172a")
        GRAY = colors.HexColor("#64748b")

        title_style = ParagraphStyle(
            "CustomTitle",
            parent=styles["Title"],
            fontSize=24,
            textColor=DARK,
            spaceAfter=6,
        )
        subtitle_style = ParagraphStyle(
            "Subtitle",
            parent=styles["Normal"],
            fontSize=12,
            textColor=GRAY,
            spaceAfter=20,
        )
        heading_style = ParagraphStyle(
            "Heading",
            parent=styles["Heading2"],
            fontSize=14,
            textColor=CYAN,
            spaceBefore=16,
            spaceAfter=8,
        )
        body_style = ParagraphStyle(
            "Body",
            parent=styles["Normal"],
            fontSize=10,
            textColor=DARK,
            spaceAfter=8,
            leading=14,
        )
        bullet_style = ParagraphStyle(
            "Bullet",
            parent=body_style,
            leftIndent=20,
            bulletIndent=10,
        )

        elements = []

        # Header
        elements.append(Paragraph("CiviqAI Intelligence Report", title_style))
        elements.append(Paragraph(
            f"{report.title} | {report.region} | Generated {report.generated_at.strftime('%B %d, %Y')}",
            subtitle_style,
        ))
        elements.append(HRFlowable(width="100%", thickness=2, color=CYAN))
        elements.append(Spacer(1, 0.2*inch))

        # Confidence score table
        data = [
            ["Confidence Score", "Use Case", "Data Sources"],
            [
                f"{report.confidence_score:.0%}",
                report.use_case.value.replace("_", " ").title(),
                ", ".join(report.data_sources[:2]),
            ],
        ]
        t = Table(data, colWidths=[1.5*inch, 2*inch, 3*inch])
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), CYAN),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTSIZE", (0, 0), (-1, -1), 9),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.HexColor("#f8fafc"), colors.white]),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
            ("PADDING", (0, 0), (-1, -1), 6),
        ]))
        elements.append(t)
        elements.append(Spacer(1, 0.2*inch))

        # Executive Summary
        elements.append(Paragraph("Executive Summary", heading_style))
        elements.append(Paragraph(_clean_markdown(report.executive_summary), body_style))

        # Sections
        for section in report.sections:
            elements.append(Paragraph(_clean_markdown(section.title), heading_style))
            elements.append(Paragraph(_clean_markdown(section.content), body_style))

        # Recommendations
        elements.append(Paragraph("Strategic Recommendations", heading_style))
        for i, rec in enumerate(report.recommendations, 1):
            elements.append(Paragraph(f"• {i}. {_clean_markdown(rec)}", bullet_style))

        # Footer note
        elements.append(Spacer(1, 0.3*inch))
        elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#e2e8f0")))
        elements.append(Paragraph(
            f"Generated by CiviqAI | Data from BigQuery Public Datasets | {datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')}",
            ParagraphStyle("Footer", parent=body_style, fontSize=8, textColor=GRAY),
        ))

        doc.build(elements)
        return buffer.getvalue()

    except ImportError:
        # Fallback: return simple text PDF bytes if ReportLab not installed
        logger.warning("reportlab_not_available")
        return f"%PDF-1.4\nCiviqAI Report: {report.title}\n{report.executive_summary}".encode()
