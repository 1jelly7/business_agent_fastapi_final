# -*- coding: utf-8 -*-
"""FastAPI 요청과 응답 데이터의 Pydantic 스키마입니다."""

# 요청 필드 검증을 위해 BaseModel과 Field를 가져옵니다.
from pydantic import BaseModel, Field
# 허용된 공급자 문자열을 제한하기 위해 Literal을 가져옵니다.
from typing import Literal


class ChatRequest(BaseModel):
    """통합 비즈니스 에이전트 채팅 요청입니다."""
    message: str = Field(min_length=1, description="분석하거나 실행할 사용자 질문")
    provider: Literal["openai", "gemini"] = Field(default="openai", description="사용할 LLM 공급자")
    thread_id: str = Field(default="business-session", min_length=1, description="멀티턴 대화 구분 값")
    # UI 프리셋 식별값을 수신해 실행 추적과 프롬프트 비교에 사용합니다.
    prompt_type: Literal["basic", "expert", "friendly", "step_by_step", "json"] = Field(
        default="basic",
        description="선택한 프롬프트 유형",
    )
    # 사용자가 자동 입력된 프롬프트를 편집한 최종 System Prompt를 수신합니다.
    system_prompt: str = Field(
        default="",
        max_length=4000,
        description="사용자 지정 System Prompt",
    )
    # System Prompt와 별개로 현재 요청에 적용할 수행 지시문을 수신합니다.
    custom_instruction: str = Field(
        default="",
        max_length=4000,
        description="사용자 지정 수행 지시문",
    )
    # Temperature 실습값을 모델이 허용하는 범위에서 검증합니다.
    temperature: float = Field(
        default=0.2,
        ge=0.0,
        le=2.0,
        description="생성 다양성 제어값",
    )
    # Top_p 실습값을 확률 범위에서 검증합니다.
    top_p: float = Field(
        default=1.0,
        gt=0.0,
        le=1.0,
        description="누적 확률 샘플링 제어값",
    )


class ToolCallRequest(BaseModel):
    """MCP 호환 도구 직접 호출 요청입니다."""
    tool_name: Literal["monthly_sales", "csv_preview", "data_summary", "data_files"]
    month: str = ""
    filename: str = "monthly_sales.csv"
    limit: int = Field(default=10, ge=1, le=100)


class A2AMessageRequest(BaseModel):
    """A2A 전문 에이전트 직접 위임 요청입니다."""
    agent_name: str = Field(min_length=1)
    message: str = Field(min_length=1)
    provider: Literal["openai", "gemini"] = "openai"
