"""법안 API - 국회 API 연동 + 투표 통계"""
from flask import Blueprint, request, jsonify, session
from extensions import db
from models import VoteStat, Vote, User
from api.national_assembly import fetch_bills, fetch_bill_detail

policies_bp = Blueprint("policies", __name__, url_prefix="/api/policies")


@policies_bp.route("/", methods=["GET"])
def list_bills():
    keyword = request.args.get("q", "").strip()
    page    = request.args.get("page", 1, type=int)
    size    = request.args.get("size", 10, type=int)
    size    = min(size, 50)  # 최대 50개

    result = fetch_bills(keyword=keyword, page=page, size=size)

    # 각 법안에 투표 통계 붙이기
    bill_ids = [b["BILL_ID"] for b in result["bills"]]
    stats_map = {}
    if bill_ids:
        stats = VoteStat.query.filter(VoteStat.bill_id.in_(bill_ids)).all()
        stats_map = {s.bill_id: s.to_dict() for s in stats}

    for bill in result["bills"]:
        bid = bill["BILL_ID"]
        bill["vote_stats"] = stats_map.get(bid, {
            "agree": 0, "disagree": 0, "neutral": 0, "total": 0,
            "agree_pct": 0, "disagree_pct": 0, "neutral_pct": 0,
        })

    # 로그인 사용자의 투표 여부
    user_id = session.get("user_id")
    if user_id and bill_ids:
        my_votes = Vote.query.filter(
            Vote.user_id == user_id, Vote.bill_id.in_(bill_ids)
        ).all()
        my_vote_map = {v.bill_id: v.vote_type for v in my_votes}
        for bill in result["bills"]:
            bill["my_vote"] = my_vote_map.get(bill["BILL_ID"])
    else:
        for bill in result["bills"]:
            bill["my_vote"] = None

    return jsonify(result)


@policies_bp.route("/<bill_id>", methods=["GET"])
def bill_detail(bill_id):
    bill = fetch_bill_detail(bill_id)
    if not bill:
        return jsonify({"error": "법안을 찾을 수 없습니다."}), 404

    stat = VoteStat.query.get(bill_id)
    bill["vote_stats"] = stat.to_dict() if stat else {
        "agree": 0, "disagree": 0, "neutral": 0, "total": 0,
        "agree_pct": 0, "disagree_pct": 0, "neutral_pct": 0,
    }

    user_id = session.get("user_id")
    if user_id:
        v = Vote.query.filter_by(user_id=user_id, bill_id=bill_id).first()
        bill["my_vote"] = v.vote_type if v else None
    else:
        bill["my_vote"] = None

    return jsonify(bill)


@policies_bp.route("/hot", methods=["GET"])
def hot_bills():
    """투표 수 기준 인기 법안 Top 5"""
    from sqlalchemy import text
    top_stats = (VoteStat.query
                 .order_by(text("agree + disagree + neutral DESC"))
                 .limit(5).all())
    result = []
    for s in top_stats:
        bill = fetch_bill_detail(s.bill_id)
        if bill:
            bill["vote_stats"] = s.to_dict()
            result.append(bill)
    return jsonify({"bills": result})
