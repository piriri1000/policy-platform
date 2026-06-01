from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, verify_jwt_in_request
from models import Policy, Vote
import os

ai_bp = Blueprint('ai', __name__)


def get_openrouter_client():
    try:
        from openai import OpenAI
        import httpx
        return OpenAI(
            api_key=os.getenv('OPENROUTER_API_KEY'),
            base_url="https://openrouter.ai/api/v1",
            http_client=httpx.Client()
        )
    except Exception:
        return None


def call_ai(system_prompt, user_prompt, max_tokens=1000):
    """OpenRouter API 호출 또는 더미 응답 반환"""
    api_key = os.getenv('OPENROUTER_API_KEY', '')
    
    if api_key and api_key != 'sk-your-openrouter-api-key-here':
        try:
            client = get_openrouter_client()
            response = client.chat.completions.create(
                model='meta-llama/llama-3.1-8b-instruct',
                messages=[
                    {'role': 'system', 'content': system_prompt},
                    {'role': 'user', 'content': user_prompt}
                ],
                max_tokens=max_tokens,
                temperature=0.7
            )
            return response.choices[0].message.content
        except Exception as e:
            return f"[AI 오류] {str(e)}"
    else:
        # 더미 응답 (API 키 없을 때)
        return generate_dummy_response(user_prompt)


def generate_dummy_response(prompt):
    """API 키 없을 때 더미 응답"""
    if '3줄 요약' in prompt or '요약' in prompt:
        return """1. 이 정책은 시민의 삶의 질 향상을 목표로 하는 중요한 사회 정책입니다.
2. 재원 마련 방안과 단계별 실행 계획이 핵심 과제입니다.
3. 장기적으로 사회 불평등 해소에 기여할 것으로 기대됩니다."""
    elif '쉬운 설명' in prompt:
        return """🎮 게임으로 설명하면?

이 정책은 마치 RPG 게임에서 '공유 자원' 시스템과 같습니다. 
모든 플레이어(국민)가 세금이라는 '골드'를 모아서, 
어려운 상황에 처한 플레이어를 돕는 '버프 스킬'을 사용하는 거예요!

🌟 핵심 포인트
• 대상: 도움이 필요한 시민들
• 방법: 공공 재원 활용
• 목표: 더 공평한 사회 만들기"""
    elif '찬반' in prompt or '논리' in prompt:
        return """✅ 찬성 논리
• 사회적 형평성 제고에 기여
• 경제적 효과 및 내수 활성화
• 장기적 사회 안정망 구축

❌ 반대 논리
• 재정 부담 증가 우려
• 도덕적 해이 발생 가능성
• 기존 제도와의 중복 문제"""
    elif '추천' in prompt:
        return "투표 기록을 바탕으로 관련 정책을 분석 중입니다."
    else:
        return "AI 분석 결과입니다. OpenRouter API 키를 설정하면 실제 분석이 제공됩니다."


@ai_bp.route('/analyze/<int:policy_id>', methods=['GET'])
def analyze_policy(policy_id):
    policy = Policy.query.get_or_404(policy_id)
    analysis_type = request.args.get('type', 'summary')

    system_prompt = "당신은 한국 정책을 분석하는 전문가입니다. 객관적이고 균형 잡힌 분석을 제공하세요."

    if analysis_type == 'summary':
        prompt = f"다음 정책을 3줄 요약해주세요:\n\n제목: {policy.title}\n내용: {policy.content}"
    elif analysis_type == 'easy':
        prompt = f"다음 정책을 중학생도 이해할 수 있게 쉽게 설명해주세요. 게임이나 일상 비유를 사용해주세요:\n\n{policy.title}\n{policy.content}"
    elif analysis_type == 'pros_cons':
        prompt = f"다음 정책의 찬성 논리 3가지와 반대 논리 3가지를 각각 설명해주세요:\n\n{policy.title}\n{policy.content}"
    else:
        return jsonify({'error': '올바른 분석 유형을 선택해주세요.'}), 400

    result = call_ai(system_prompt, prompt)
    return jsonify({'analysis': result, 'type': analysis_type})


@ai_bp.route('/recommend', methods=['GET'])
@jwt_required()
def recommend_policies():
    user_id = int(get_jwt_identity())
    user_votes = Vote.query.filter_by(user_id=user_id).all()

    if not user_votes:
        policies = Policy.query.limit(3).all()
        return jsonify({
            'recommendations': [p.to_dict() for p in policies],
            'reason': '아직 투표 기록이 없어 인기 정책을 추천합니다.'
        })

    voted_ids = [v.policy_id for v in user_votes]
    agree_votes = [v for v in user_votes if v.vote_type == 'agree']

    # 찬성한 정책들의 카테고리 분석
    from collections import Counter
    agree_categories = []
    for v in agree_votes:
        policy = Policy.query.get(v.policy_id)
        if policy:
            agree_categories.append(policy.category)

    if agree_categories:
        top_category = Counter(agree_categories).most_common(1)[0][0]
        recommendations = Policy.query.filter(
            Policy.category == top_category,
            ~Policy.id.in_(voted_ids)
        ).limit(3).all()
    else:
        recommendations = Policy.query.filter(~Policy.id.in_(voted_ids)).limit(3).all()

    if not recommendations:
        recommendations = Policy.query.filter(~Policy.id.in_(voted_ids)).limit(3).all()

    return jsonify({
        'recommendations': [p.to_dict() for p in recommendations],
        'reason': f'{top_category if agree_categories else "다양한"} 분야 관심 기반 추천'
    })
