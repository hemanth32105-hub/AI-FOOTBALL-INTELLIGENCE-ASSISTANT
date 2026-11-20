import logging
from typing import List, Optional
from fastapi import APIRouter, HTTPException, Query, Response

from backend.app.schemas.match_report import (
    MatchReportOut,
    MatchReportSummary,
    GenerateReportRequest,
)
from backend.app.services.report_generation_service import report_generation_service

logger = logging.getLogger(__name__)

router = APIRouter(tags=["Match Reports"])


@router.post("/matches/{match_id}/reports", response_model=MatchReportOut)
async def generate_match_report(
    match_id: int,
    request: Optional[GenerateReportRequest] = None,
):
    """
    Generate a comprehensive professional football match report for the given match.
    Collects facts, statistics, tactical breakdowns, player ratings, canonical timeline,
    and AI tactical commentary. Renders and stores both JSON data and PDF artifact.
    """
    if request is None:
        request = GenerateReportRequest()

    try:
        report = await report_generation_service.generate_and_save_report(
            match_id=match_id,
            request=request,
        )
        return report
    except ValueError as ve:
        raise HTTPException(status_code=404, detail=str(ve))
    except Exception as e:
        logger.exception(f"Error generating match report for match {match_id}: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to generate match report: {str(e)}",
        )


@router.get("/matches/{match_id}/reports", response_model=List[MatchReportSummary])
async def list_match_reports(match_id: int):
    """
    List all previously generated reports for the specified match.
    """
    try:
        return report_generation_service.list_reports(match_id)
    except Exception as e:
        logger.exception(f"Error listing match reports for match {match_id}: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to list match reports: {str(e)}",
        )


@router.get("/matches/{match_id}/reports/{report_id}", response_model=MatchReportOut)
async def get_match_report(match_id: int, report_id: str):
    """
    Retrieve a previously generated match report by ID.
    """
    report = report_generation_service.get_report(match_id, report_id)
    if not report:
        raise HTTPException(
            status_code=404,
            detail=f"Report {report_id} not found for match {match_id}",
        )
    return report


@router.get("/matches/{match_id}/reports/{report_id}/pdf")
async def get_match_report_pdf(match_id: int, report_id: str):
    """
    Download the generated PDF document for the specified match report.
    """
    pdf_bytes = report_generation_service.get_report_pdf(match_id, report_id)
    if not pdf_bytes:
        raise HTTPException(
            status_code=404,
            detail=f"PDF for report {report_id} not found for match {match_id}",
        )

    filename = f"match_report_{match_id}_{report_id[:8]}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
            "Content-Type": "application/pdf",
        },
    )
