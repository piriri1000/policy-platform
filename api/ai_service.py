"""
AI 분석 서비스 모듈
- OpenRouter AI 모델 활용 (OpenAI 호환 API)
- DB 캐싱으로 중복 API 비용 절감
- API 키 없을 시 더미 응답 반환
"""
import hashlib
import json
import httpx
from flask import current_app
from extensions import db
from models import AICache

# ─── 분석 유형별 프롬프트 ────────────────────────────────────────────────────
PROMPTS = {
    "summary": """
당신은 시민이 법안을 이해하도록 돕는 전문 해설가입니다.
다음 법안을 일반 시민이 읽기 쉽게 3문장으로 요약해주세요.
전문용어는 쉬운 말로 바꾸고, 핵심 내용만 담아주세요.
마지막에 "이 법안이 통과되면 ○○○에게 도움이 됩니다." 형식으로 마무리해주세요.

법안명: {bill_name}
법안 내용: {bill_content}
""",
    "easy": """
당신은 중학생에게 법안을 설명하는 선생님입니다.
다음 법안을 중학생도 이해할 수 있도록 아주 쉽게 설명해주세요.
비유나 예시를 활용하고, 일상생활과 연결해서 설명해주세요.
200자 이내로 작성해주세요.

법안명: {bill_name}
법안 내용: {bill_content}
""",
    "pros": """
당신은 중립적인 정책 분석가입니다.
다음 법안의 찬성 논리를 3가지 bullet point로 작성해주세요.
각 논리는 구체적인 근거와 함께 설명해주세요.
형식: • [논리 제목]: [구체적 설명]

법안명: {bill_name}
법안 내용: {bill_content}
""",
    "cons": """
당신은 중립적인 정책 분석가입니다.
다음 법안의 반대 논리를 3가지 bullet point로 작성해주세요.
각 논리는 구체적인 근거와 함께 설명해주세요.
형식: • [논리 제목]: [구체적 설명]

법안명: {bill_name}
법안 내용: {bill_content}
""",
    "impact": """
당신은 사회경제 정책 전문가입니다.
다음 법안이 사회·경제에 미치는 영향을 단기(1~2년)와 장기(5년 이상)로 나누어 분석해주세요.
각각 2~3문장으로 작성해주세요.

법안명: {bill_name}
법안 내용: {bill_content}
""",
    "chat": "{message}",
}

DUMMY_RESPONSES = {
    "summary": "이 법안은 시민의 삶을 개선하기 위한 중요한 입법 시도입니다. 정부와 민간이 협력하여 사회적 문제를 해결하고자 하는 내용을 담고 있습니다. 이 법안이 통과되면 관련 분야의 국민 삶의 질 향상에 도움이 됩니다.",
    "easy": "쉽게 말하면, 이 법안은 우리 생활을 더 편리하고 안전하게 만들기 위한 규칙을 새로 만드는 것입니다. 마치 학교 규칙이 학생들을 보호하듯이, 이 법은 국민을 보호하고 지원합니다.",
    "pros": "• 사회적 약자 지원 강화: 취약 계층의 생활 안정에 직접적으로 기여합니다.\n• 장기적 사회 통합 효과: 사회적 갈등을 줄이고 공동체 결속력을 강화합니다.\n• 관련 산업 활성화: 정책 시행으로 새로운 일자리와 경제 활동이 창출됩니다.",
    "cons": "• 재정 부담 증가: 새로운 복지·지원 예산 확보가 필요하여 국가 재정에 부담이 될 수 있습니다.\n• 집행 효율성 문제: 관련 인프라 및 행정 시스템 구축에 상당한 시간이 소요됩니다.\n• 부작용 우려: 예상치 못한 도덕적 해이나 시장 왜곡이 발생할 수 있습니다.",
    "impact": "단기적으로는 행정 비용 증가와 제도 시행 초기의 혼란이 예상됩니다. 장기적으로는 사회 안전망 강화와 삶의 질 향상으로 사회 전반의 생산성과 행복지수가 높아질 것으로 기대됩니다.",
    "chat": "안녕하세요! PolicyVote AI 어시스턴트입니다. 정책에 관한 질문에 답변드리겠습니다. (실제 AI 기능은 OPENROUTER_API_KEY 설정 후 이용 가능합니다.)",
}


def _get_cache_key(analysis_type: str, bill_id: str) -> str:
    return f"{analysis_type}:{bill_id}"


def _make_openrouter_client(api_key: str):
    """
    ✅ OpenRouter 클라이언트 생성
    OpenRouter는 OpenAI 호환 API를 제공합니다.
    httpx.Client()를 명시적으로 주입하여 프록시 충돌을 방지합니다.
    """
    from openai import OpenAI
    return OpenAI(
        api_key=api_key,
        base_url="https://openrouter.ai/api/v1",
        http_client=httpx.Client()
    )


def analyze_bill(bill_name: str, bill_content: str, bill_id: str,
                 analysis_type: str = "summary") -> dict:
    """법안 AI 분석 - DB 캐시 우선 확인"""
    if analysis_type not in PROMPTS:
        return {"error": "지원하지 않는 분석 유형입니다.", "type": analysis_type}

    cache_key = _get_cache_key(analysis_type, bill_id)
    cached = AICache.query.filter_by(cache_key=cache_key).first()
    if cached:
        return {"result": cached.result, "cached": True, "type": analysis_type}

    api_key = current_app.config.get("OPENROUTER_API_KEY", "")
    if not api_key:
        dummy = DUMMY_RESPONSES.get(analysis_type, "AI 분석 결과입니다.")
        return {"result": dummy, "cached": False, "dummy": True, "type": analysis_type}

    try:
        client = _make_openrouter_client(api_key)
        prompt = PROMPTS[analysis_type].format(
            bill_name=bill_name,
            bill_content=bill_content or bill_name,
            message="",
        )
        resp = client.chat.completions.create(
            model=current_app.config["OPENROUTER_MODEL"],
            messages=[{"role": "user", "content": prompt}],
            max_tokens=600,
            temperature=0.7,
        )
        result_text = resp.choices[0].message.content.strip()

        # DB에 저장
        ai_cache = AICache(cache_key=cache_key, result=result_text)
        db.session.add(ai_cache)
        db.session.commit()

        return {"result": result_text, "cached": False, "type": analysis_type}

    except Exception as e:
        current_app.logger.error(f"OpenRouter API 오류: {e}")
        dummy = DUMMY_RESPONSES.get(analysis_type, "분석 중 오류가 발생했습니다.")
        return {"result": dummy, "cached": False, "dummy": True,
                "error": str(e), "type": analysis_type}


def chat_with_ai(message: str, history: list) -> dict:
    """AI 챗봇 - 정책 질문 답변"""
    api_key = current_app.config.get("OPENROUTER_API_KEY", "")
    if not api_key:
        return {"reply": DUMMY_RESPONSES["chat"], "dummy": True}

    try:
        client = _make_openrouter_client(api_key)

        system_prompt = (
            "당신은 PolicyVote 플랫폼의 AI 어시스턴트입니다. "
            "대한민국 법안과 정책에 대해 중립적이고 객관적으로 설명합니다. "
            "시민이 정책을 쉽게 이해할 수 있도록 친절하고 명확하게 답변하세요. "
            "특정 정당이나 정치적 입장을 지지하지 마세요."
        )
        messages = [{"role": "system", "content": system_prompt}]
        # 최근 8턴 히스토리만 포함 (토큰 절약)
        for h in history[-8:]:
            if h.get("role") in ("user", "assistant"):
                messages.append({"role": h["role"], "content": h["content"]})
        messages.append({"role": "user", "content": message})

        resp = client.chat.completions.create(
            model=current_app.config["OPENROUTER_MODEL"],
            messages=messages,
            max_tokens=500,
            temperature=0.7,
        )
        reply = resp.choices[0].message.content.strip()
        return {"reply": reply}

    except Exception as e:
        current_app.logger.error(f"챗봇 API 오류: {e}")
        return {"reply": "죄송합니다, 일시적인 오류가 발생했습니다. 잠시 후 다시 시도해주세요.",
                "error": str(e)}


def get_recommendations(vote_history: list, all_bills: list) -> list:
    """투표 기록 기반 법안 추천 (카테고리 유사도 기반)"""
    if not vote_history:
        return all_bills[:3]

    # 많이 찬성한 카테고리 추출
    agreed_cats: dict[str, int] = {}
    for v in vote_history:
        if v["vote_type"] == "agree":
            cat = v.get("category", "일반")
            agreed_cats[cat] = agreed_cats.get(cat, 0) + 1

    if not agreed_cats:
        return all_bills[:3]

    top_cats = sorted(agreed_cats, key=agreed_cats.get, reverse=True)[:2]
    voted_ids = {v["bill_id"] for v in vote_history}

    recommended = [
        b for b in all_bills
        if b["BILL_ID"] not in voted_ids and b.get("CATEGORY", "") in top_cats
    ]
    return (recommended + [b for b in all_bills if b["BILL_ID"] not in voted_ids])[:4]