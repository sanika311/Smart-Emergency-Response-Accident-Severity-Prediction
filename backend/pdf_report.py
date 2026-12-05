"""Generate a concise PDF summary report using ReportLab."""

from __future__ import annotations

from datetime import datetime, timezone
from io import BytesIO
from typing import Any

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle


def _styled_table(data: list[list[Any]], col_widths: list[float]) -> Table:
    table = Table(data, colWidths=col_widths, repeatRows=1)
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1E293B")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, 0), 9),
                ("BOTTOMPADDING", (0, 0), (-1, 0), 7),
                ("TOPPADDING", (0, 0), (-1, 0), 7),
                ("BACKGROUND", (0, 1), (-1, -1), colors.HexColor("#F8FAFC")),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F1F5F9")]),
                ("TEXTCOLOR", (0, 1), (-1, -1), colors.HexColor("#0F172A")),
                ("FONTNAME", (0, 1), (-1, -1), "Helvetica"),
                ("FONTSIZE", (0, 1), (-1, -1), 8.5),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#CBD5E1")),
                ("ALIGN", (1, 0), (-1, -1), "RIGHT"),
                ("ALIGN", (0, 0), (0, -1), "LEFT"),
                ("TOPPADDING", (0, 1), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 1), (-1, -1), 5),
            ]
        )
    )
    return table


def build_summary_pdf(summary: dict[str, Any], metrics: dict[str, Any]) -> bytes:
    """Build a concise PDF executive report from analytics summary and model metrics."""
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=18 * mm,
        rightMargin=18 * mm,
        topMargin=16 * mm,
        bottomMargin=16 * mm,
        title="Smart Emergency Response & Accident Severity Prediction System - Summary Report",
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "ReportTitle",
        parent=styles["Title"],
        fontName="Helvetica-Bold",
        fontSize=16,
        leading=20,
        textColor=colors.HexColor("#0F172A"),
        spaceAfter=4,
    )
    subtitle_style = ParagraphStyle(
        "ReportSubtitle",
        parent=styles["Normal"],
        fontSize=9.5,
        textColor=colors.HexColor("#475569"),
        spaceAfter=12,
    )
    section_style = ParagraphStyle(
        "SectionHeading",
        parent=styles["Heading2"],
        fontName="Helvetica-Bold",
        fontSize=12,
        textColor=colors.HexColor("#1E3A8A"),
        spaceBefore=10,
        spaceAfter=6,
    )
    body_style = ParagraphStyle(
        "BodyTextCustom",
        parent=styles["Normal"],
        fontSize=9.5,
        leading=13.5,
        textColor=colors.HexColor("#334155"),
        spaceAfter=6,
    )

    generated_ts = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    kpis = summary.get("kpis", {})

    elements: list[Any] = [
        Paragraph(
            "Smart Emergency Response &amp; Accident Severity Prediction System",
            title_style,
        ),
        Paragraph(
            f"Generated: {generated_ts} &nbsp;|&nbsp; Model: {metrics.get('model_name', 'Random Forest Classifier')}",
            subtitle_style,
        ),
        Paragraph(
            "This report summarizes accident patterns in the active dataset and the classification "
            "performance of the trained machine learning pipeline across Slight, Serious, and Fatal categories.",
            body_style,
        ),
    ]

    # Section 1: Dataset & KPIs
    elements.append(Paragraph("1. Dataset Overview &amp; Key Indicators", section_style))
    kpi_rows = [
        ["Metric", "Value"],
        ["Total Accident Records", f"{kpis.get('total_accidents', 0):,}"],
        ["Total Casualties Recorded", f"{kpis.get('total_casualties', 0):,}"],
        ["Average Speed Limit", f"{kpis.get('avg_speed_limit', 0)} mph"],
        ["Average Visibility", f"{kpis.get('avg_visibility_km', 0)} km"],
        ["Serious + Fatal Share", f"{kpis.get('high_severity_rate', 0)}%"],
    ]
    elements.append(_styled_table(kpi_rows, [110 * mm, 64 * mm]))
    elements.append(Spacer(1, 6))

    # Section 2: Severity Distribution
    elements.append(Paragraph("2. Severity Distribution", section_style))
    sev_rows = [["Severity Category", "Accident Count", "Share (%)"]]
    for item in summary.get("severity_distribution", []):
        sev_rows.append(
            [item["name"], f"{item['count']:,}", f"{item['percentage']}%"]
        )
    elements.append(_styled_table(sev_rows, [74 * mm, 50 * mm, 50 * mm]))
    elements.append(Spacer(1, 6))

    # Section 3: Model Evaluation Metrics
    elements.append(Paragraph("3. Machine Learning Model Evaluation", section_style))
    eval_rows = [
        ["Evaluation Metric", "Score"],
        ["Test Accuracy", f"{metrics.get('accuracy', 0)}%"],
        ["Weighted Precision", f"{metrics.get('precision_weighted', 0)}%"],
        ["Weighted Recall", f"{metrics.get('recall_weighted', 0)}%"],
        ["Weighted F1-Score", f"{metrics.get('f1_weighted', 0)}%"],
        ["Macro F1-Score", f"{metrics.get('f1_macro', 0)}%"],
        ["Weighted ROC-AUC (OvR)", f"{metrics.get('roc_auc_weighted', 0)}%"],
    ]
    elements.append(_styled_table(eval_rows, [110 * mm, 64 * mm]))
    elements.append(Spacer(1, 6))

    # Section 4: Per-class metrics
    per_class = metrics.get("per_class", [])
    if per_class:
        elements.append(Paragraph("4. Per-Class Classification Breakdown", section_style))
        cls_rows = [["Class", "Precision (%)", "Recall (%)", "F1-Score (%)", "Test Support"]]
        for row in per_class:
            cls_rows.append(
                [
                    row["label"],
                    f"{row['precision']}%",
                    f"{row['recall']}%",
                    f"{row['f1_score']}%",
                    f"{row['support']:,}",
                ]
            )
        elements.append(_styled_table(cls_rows, [42 * mm, 33 * mm, 33 * mm, 33 * mm, 33 * mm]))
        elements.append(Spacer(1, 6))

    # Section 5: Top Predictive Features
    top_features = metrics.get("feature_importances", [])[:6]
    if top_features:
        elements.append(Paragraph("5. Top Predictive Risk Factors", section_style))
        feat_rows = [["Feature", "Relative Importance (%)"]]
        for feat in top_features:
            feat_rows.append([feat["label"], f"{feat['importance']}%"])
        elements.append(_styled_table(feat_rows, [110 * mm, 64 * mm]))

    doc.build(elements)
    pdf_bytes = buffer.getvalue()
    buffer.close()
    return pdf_bytes
