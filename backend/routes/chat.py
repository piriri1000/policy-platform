from flask import Blueprint, request, jsonify
from routes.ai_routes import call_ai
from models import Policy

chat_bp = Blueprint('chat', __name__)

SYSTEM_PROMPT = """당신은 한국 정책 전문 AI 어시스턴트입니다. 
사용자가 정책에 대해 질문하면 친절하고 알기 쉽게 설명해주세요.
답변은 항상 한국어로 하고, 200자 이내로 간결하게 작성하세요.
정치적으로 편향되지 않도록 객관적인 입장을 유지하세요."""


@chat_bp.route('/chat', methods=['POST'])
def chat():
    data = request.get_json()

    if not data or 'message' not in data:
        return jsonify({'error': '메시지를 입력해주세요.'}), 400

    user_message = data['message']
    policy_id = data.get('policy_id')

    context = ""
    if policy_id:
        policy = Policy.query.get(policy_id)
        if policy:
            context = f"\n\n현재 보고 있는 정책:\n제목: {policy.title}\n내용: {policy.content[:500]}..."

    full_message = user_message + context
    response = call_ai(SYSTEM_PROMPT, full_message, max_tokens=300)

    return jsonify({'response': response})
