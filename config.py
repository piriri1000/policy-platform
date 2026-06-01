import os
from dotenv import load_dotenv

load_dotenv()


class Config:
    SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-key-please-change")
    SQLALCHEMY_DATABASE_URI = os.getenv("DATABASE_URL", "sqlite:///policyvote.db")
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    JSON_AS_ASCII = False  # 한글 JSON 응답 지원

    # 국회 Open API
    ASSEMBLY_API_KEY = os.getenv("ASSEMBLY_API_KEY", "")
    ASSEMBLY_BASE_URL = "https://open.assembly.go.kr/portal/openapi"
    ASSEMBLY_BILL_ENDPOINT = "TVBPMBILL11"

    # OpenRouter (OpenAI 호환 API)
    OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY", "")
    OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1"
    OPENROUTER_MODEL = "meta-llama/llama-3.1-8b-instruct"

    # 캐시 설정 (초 단위)
    CACHE_TTL_BILLS = 3600          # 법안 목록: 1시간
    CACHE_TTL_BILL_DETAIL = 7200    # 법안 상세: 2시간
    CACHE_MAX_SIZE = 500

    # 경험치 설정
    XP_VOTE = 10
    XP_COMMENT = 5
    XP_LOGIN = 2

    # 레벨 임계값
    LEVEL_THRESHOLDS = [0, 50, 150, 300, 500, 800, 1200, 1800, 2600, 3600, 5000]
    LEVEL_NAMES = ["새싹 시민", "관심 시민", "활동 시민", "정책 탐구자", "법안 분석가",
                   "정책 전문가", "시민 대표", "정책 리더", "민주주의 수호자", "입법 현자", "민주주의 영웅"]
