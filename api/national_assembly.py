"""
국회 Open API 연동 모듈
- 실제 법안 데이터 조회
- 캐싱 처리 (인메모리 TTLCache)
- API 실패 시 더미 데이터 폴백
"""
import requests
import hashlib
from flask import current_app
from extensions import bill_list_cache, bill_detail_cache

# ─── 더미 데이터 (API 키 없거나 실패 시 사용) ─────────────────────────────────
DUMMY_BILLS = [
    {
        "BILL_ID": "PRC_DUMMY001", "BILL_NO": "2200001",
        "BILL_NAME": "청년 주거 지원에 관한 특별법안",
        "PROPOSER": "홍길동 외 10인", "PROPOSE_DT": "2024-03-15",
        "PROC_RESULT_CD": "위원회심사", "COMMITTEE": "국토교통위원회",
        "AGE": "22", "SUMMARY": "만 19~34세 무주택 청년의 주거 안정을 위해 주거 바우처 지원 및 공공임대주택 공급을 확대하는 내용을 담고 있습니다.",
        "CATEGORY": "주거/복지",
    },
    {
        "BILL_ID": "PRC_DUMMY002", "BILL_NO": "2200002",
        "BILL_NAME": "재생에너지 전환 촉진 및 탄소중립 실현에 관한 법률안",
        "PROPOSER": "김환경 외 20인", "PROPOSE_DT": "2024-02-28",
        "PROC_RESULT_CD": "본회의부의", "COMMITTEE": "산업통상자원중소벤처기업위원회",
        "AGE": "22", "SUMMARY": "2030년까지 재생에너지 발전 비율을 40%로 확대하고, 석탄발전소 단계적 폐쇄 일정을 법제화하는 내용입니다.",
        "CATEGORY": "환경/에너지",
    },
    {
        "BILL_ID": "PRC_DUMMY003", "BILL_NO": "2200003",
        "BILL_NAME": "공립유치원 무상교육 전면 시행에 관한 유아교육법 일부개정법률안",
        "PROPOSER": "이교육 외 15인", "PROPOSE_DT": "2024-01-10",
        "PROC_RESULT_CD": "위원회심사", "COMMITTEE": "교육위원회",
        "AGE": "22", "SUMMARY": "만 3~5세 모든 아동의 공립유치원 교육비를 국가가 전액 부담하여 교육 기회 균등을 실현합니다.",
        "CATEGORY": "교육",
    },
    {
        "BILL_ID": "PRC_DUMMY004", "BILL_NO": "2200004",
        "BILL_NAME": "기본소득 시범 도입에 관한 사회보장기본법 일부개정법률안",
        "PROPOSER": "박복지 외 8인", "PROPOSE_DT": "2024-04-05",
        "PROC_RESULT_CD": "소관위접수", "COMMITTEE": "보건복지위원회",
        "AGE": "22", "SUMMARY": "특정 지역 주민을 대상으로 월 50만원 기본소득을 2년간 지급하는 시범사업을 실시하고 효과를 분석합니다.",
        "CATEGORY": "복지/경제",
    },
    {
        "BILL_ID": "PRC_DUMMY005", "BILL_NO": "2200005",
        "BILL_NAME": "수도권광역급행철도 조기 완공 및 노선 확대에 관한 특별법안",
        "PROPOSER": "최교통 외 25인", "PROPOSE_DT": "2024-03-20",
        "PROC_RESULT_CD": "위원회심사", "COMMITTEE": "국토교통위원회",
        "AGE": "22", "SUMMARY": "GTX A·B·C 노선 조기 완공 및 D·E 노선 사전타당성 조사 착수를 통해 수도권 교통 문제를 해결합니다.",
        "CATEGORY": "교통/인프라",
    },
    {
        "BILL_ID": "PRC_DUMMY006", "BILL_NO": "2200006",
        "BILL_NAME": "1회용 플라스틱 사용 금지 및 대체재 지원에 관한 법률안",
        "PROPOSER": "정환경 외 30인", "PROPOSE_DT": "2024-02-01",
        "PROC_RESULT_CD": "본회의부의", "COMMITTEE": "환경노동위원회",
        "AGE": "22", "SUMMARY": "2027년까지 식음료 분야 일회용 플라스틱을 단계적으로 전면 금지하고, 대체재 개발 기업을 지원합니다.",
        "CATEGORY": "환경",
    },
    {
        "BILL_ID": "PRC_DUMMY007", "BILL_NO": "2200007",
        "BILL_NAME": "중소기업 디지털 전환 지원 확대를 위한 중소기업기본법 일부개정법률안",
        "PROPOSER": "한중소 외 12인", "PROPOSE_DT": "2024-05-01",
        "PROC_RESULT_CD": "소관위접수", "COMMITTEE": "산업통상자원중소벤처기업위원회",
        "AGE": "22", "SUMMARY": "AI·클라우드 도입 지원 바우처 사업 규모를 3배 확대하여 중소기업의 디지털 경쟁력을 강화합니다.",
        "CATEGORY": "경제/산업",
    },
    {
        "BILL_ID": "PRC_DUMMY008", "BILL_NO": "2200008",
        "BILL_NAME": "노인 장기요양보험 급여 확대 및 요양보호사 처우 개선에 관한 법률안",
        "PROPOSER": "오복지 외 18인", "PROPOSE_DT": "2024-01-25",
        "PROC_RESULT_CD": "원안가결", "COMMITTEE": "보건복지위원회",
        "AGE": "22", "SUMMARY": "장기요양 등급 기준 완화 및 재가 급여 30% 인상으로 더 많은 어르신이 돌봄 서비스를 받을 수 있도록 합니다.",
        "CATEGORY": "복지/의료",
    },
    {
        "BILL_ID": "PRC_DUMMY009", "BILL_NO": "2200009",
        "BILL_NAME": "반려동물 의료비 부담 경감을 위한 동물보호법 일부개정법률안",
        "PROPOSER": "유동물 외 22인", "PROPOSE_DT": "2024-04-18",
        "PROC_RESULT_CD": "위원회심사", "COMMITTEE": "농림축산식품해양수산위원회",
        "AGE": "22", "SUMMARY": "반려동물 필수 의료 행위에 표준 수가제를 도입하고 반려동물 건강보험 활성화를 지원합니다.",
        "CATEGORY": "생활/문화",
    },
    {
        "BILL_ID": "PRC_DUMMY010", "BILL_NO": "2200010",
        "BILL_NAME": "인공지능 기본법 제정안",
        "PROPOSER": "강AI 외 35인", "PROPOSE_DT": "2024-05-10",
        "PROC_RESULT_CD": "소관위접수", "COMMITTEE": "과학기술정보방송통신위원회",
        "AGE": "22", "SUMMARY": "AI 개발·활용의 기본 원칙과 안전 기준을 법제화하여 국민의 기본권을 보호하고 AI 산업의 신뢰성을 높입니다.",
        "CATEGORY": "과학/기술",
    },
]


def _make_cache_key(keyword: str, page: int, size: int) -> str:
    raw = f"{keyword}:{page}:{size}"
    return hashlib.md5(raw.encode()).hexdigest()


def fetch_bills(keyword: str = "", page: int = 1, size: int = 10) -> dict:
    """
    국회 Open API에서 법안 목록 조회.
    캐시 히트 시 바로 반환, 미스 시 API 호출.
    API 실패 시 더미 데이터 반환.
    """
    cache_key = _make_cache_key(keyword, page, size)
    if cache_key in bill_list_cache:
        return bill_list_cache[cache_key]

    api_key = current_app.config.get("ASSEMBLY_API_KEY", "")
    if not api_key:
        result = _filter_dummy(keyword, page, size)
        bill_list_cache[cache_key] = result
        return result

    try:
        url = "https://open.assembly.go.kr/portal/openapi/TVBPMBILL11"
        params = {
            "KEY":       api_key,
            "Type":      "json",
            "pIndex":    page,
            "pSize":     size,
            "AGE":       current_app.config.get("ASSEMBLY_AGE", "22"),  # ✅ FIX: 필수 파라미터
            "BILL_NAME": keyword,
        }
        resp = requests.get(url, params=params, timeout=8)
        resp.raise_for_status()
        data = resp.json()

        # ✅ FIX: 최상위 RESULT 에러 응답 처리 (ERROR-300 등)
        if "RESULT" in data:
            err = data["RESULT"]
            raise ValueError(f"API 오류 {err.get('CODE')}: {err.get('MESSAGE')}")

        endpoint_key = current_app.config["ASSEMBLY_BILL_ENDPOINT"]
        endpoint_data = data.get(endpoint_key, [])

        if not endpoint_data or not isinstance(endpoint_data[0], dict) or "head" not in endpoint_data[0]:
            raise ValueError("API 응답 구조 오류")

        head = endpoint_data[0]["head"]
        total_count = head[0].get("list_total_count", 0)
        result_code = head[1]["RESULT"]["CODE"]

        # INFO-200 은 "데이터 없음" 정상 케이스
        if result_code not in ("INFO-000", "INFO-200"):
            raise ValueError(f"API 오류: {head[1]['RESULT']['MESSAGE']}")

        # row 블록은 데이터가 있을 때만 존재
        rows = endpoint_data[1].get("row", []) if len(endpoint_data) > 1 else []
        bills = [_normalize_api_bill(r) for r in rows]

        result = {"bills": bills, "total": total_count, "page": page,
                  "size": size, "source": "api"}
        bill_list_cache[cache_key] = result
        return result

    except Exception as e:
        current_app.logger.warning(f"국회 API 호출 실패: {e} → 더미 데이터 사용")
        result = _filter_dummy(keyword, page, size)
        result["source"] = "dummy"
        bill_list_cache[cache_key] = result
        return result


def fetch_bill_detail(bill_id: str) -> dict | None:
    """법안 상세 조회. 더미에서는 ID로 찾아 반환."""
    if bill_id in bill_detail_cache:
        return bill_detail_cache[bill_id]

    # 더미에서 먼저 찾기
    for b in DUMMY_BILLS:
        if b["BILL_ID"] == bill_id:
            bill_detail_cache[bill_id] = b
            return b

    api_key = current_app.config.get("ASSEMBLY_API_KEY", "")
    if not api_key:
        return None

    try:
        url = f"{current_app.config['ASSEMBLY_BASE_URL']}/{current_app.config['ASSEMBLY_BILL_ENDPOINT']}"
        params = {
            "KEY":    api_key,
            "Type":   "json",
            "pIndex": 1,
            "pSize":  1,
            "AGE":    current_app.config.get("ASSEMBLY_AGE", "22"),  # ✅ FIX: 필수 파라미터
            "BILL_ID": bill_id,
        }
        resp = requests.get(url, params=params, timeout=8)
        resp.raise_for_status()
        data = resp.json()

        # 최상위 에러 처리
        if "RESULT" in data:
            return None

        endpoint_key = current_app.config["ASSEMBLY_BILL_ENDPOINT"]
        endpoint_data = data.get(endpoint_key, [])

        if not endpoint_data or not isinstance(endpoint_data[0], dict) or "head" not in endpoint_data[0]:
            return None

        result_code = endpoint_data[0]["head"][1]["RESULT"]["CODE"]
        if result_code not in ("INFO-000", "INFO-200"):
            return None

        rows = endpoint_data[1].get("row", []) if len(endpoint_data) > 1 else []
        if not rows:
            return None

        bill = _normalize_api_bill(rows[0])
        bill_detail_cache[bill_id] = bill
        return bill

    except Exception as e:
        current_app.logger.warning(f"법안 상세 API 실패({bill_id}): {e}")
        return None


def _normalize_api_bill(row: dict) -> dict:
    """국회 API 응답 필드를 내부 표준 형식으로 변환"""
    return {
        "BILL_ID":        row.get("BILL_ID", ""),
        "BILL_NO":        row.get("BILL_NO", ""),
        "BILL_NAME":      row.get("BILL_NAME", "제목 없음"),
        "PROPOSER":       row.get("PROPOSER", ""),
        "PROPOSE_DT":     row.get("PROPOSE_DT", ""),
        "PROC_RESULT_CD": row.get("PROC_RESULT_CD", ""),
        "COMMITTEE":      row.get("COMMITTEE", ""),
        "AGE":            row.get("AGE", ""),
        "SUMMARY":        row.get("DETAIL_LINK", ""),  # 실제 API는 요약 없음; 링크 활용
        "CATEGORY":       _guess_category(row.get("BILL_NAME", "")),
    }


def _filter_dummy(keyword: str, page: int, size: int) -> dict:
    filtered = DUMMY_BILLS
    if keyword:
        kw = keyword.lower()
        filtered = [b for b in DUMMY_BILLS if kw in b["BILL_NAME"].lower()]
    total = len(filtered)
    start = (page - 1) * size
    bills = filtered[start: start + size]
    return {"bills": bills, "total": total, "page": page, "size": size, "source": "dummy"}


def _guess_category(bill_name: str) -> str:
    mapping = {
        "주거": "주거/복지", "임대": "주거/복지", "재생에너지": "환경/에너지",
        "탄소": "환경/에너지", "플라스틱": "환경", "교육": "교육",
        "유치원": "교육", "학교": "교육", "복지": "복지/의료",
        "의료": "복지/의료", "교통": "교통/인프라", "철도": "교통/인프라",
        "기본소득": "복지/경제", "중소기업": "경제/산업", "AI": "과학/기술",
        "인공지능": "과학/기술", "반려": "생활/문화",
    }
    for kw, cat in mapping.items():
        if kw in bill_name:
            return cat
    return "일반"