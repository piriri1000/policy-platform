"""AI 분석 및 챗봇 API"""
from flask import Blueprint, request, jsonify, session
from models import User, Vote
from api.ai_service import analyze_bill, chat_with_ai, get_recommendations
from api.national_assembly import fetch_bill_detail, fetch_bills

ai_bp = Blueprint("ai", __name__, url_prefix="/api/ai")


@ai_bp.route("/analyze/<bill_id>", methods=["GET"])
def analyze(bill_id):
    analysis_type = request.args.get("type", "summary")
    bill = fetch_bill_detail(bill_id)
    if not bill:
        return jsonify({"error": "법안을 찾을 수 없습니다."}), 404

    result = analyze_bill(
        bill_name=bill["BILL_NAME"],
        bill_content=bill.get("SUMMARY", bill["BILL_NAME"]),
        bill_id=bill_id,
        analysis_type=analysis_type,
    )
    return jsonify(result)


@ai_bp.route("/chat", methods=["POST"])
def chat():
    data    = request.get_json(silent=True) or {}
    message = (data.get("message") or "").strip()
    history = data.get("history", [])

    if not message:
        return jsonify({"error": "message가 필요합니다."}), 400
    if len(message) > 500:
        return jsonify({"error": "메시지는 500자 이내여야 합니다."}), 400

    result = chat_with_ai(message=message, history=history)
    return jsonify(result)


@ai_bp.route("/recommend", methods=["GET"])
def recommend():
    user_id = session.get("user_id")
    vote_history = []

    if user_id:
        user = User.query.get(user_id)
        if user:
            votes = user.votes.order_by(None).limit(20).all()
            for v in votes:
                from api.national_assembly import fetch_bill_detail as fbd
                bill = fbd(v.bill_id)
                vote_history.append({
                    "bill_id": v.bill_id,
                    "vote_type": v.vote_type,
                    "category": bill.get("CATEGORY", "일반") if bill else "일반",
                })

    all_bills_result = fetch_bills(page=1, size=50)
    recommended = get_recommendations(vote_history, all_bills_result["bills"])
    return jsonify({"recommendations": recommended})
