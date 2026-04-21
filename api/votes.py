"""투표 API - 찬성/반대/중립 + 경험치 적립 (안전 버전)"""

from flask import Blueprint, request, jsonify, session
from extensions import db
from models import Vote, VoteStat, User
from api.national_assembly import fetch_bill_detail
from config import Config

votes_bp = Blueprint("votes", __name__, url_prefix="/api/votes")

VALID_TYPES = {"agree", "disagree", "neutral"}


# ─────────────────────────────
# 로그인 체크
# ─────────────────────────────
def _require_login():
    uid = session.get("user_id")
    if not uid:
        return None, (jsonify({"error": "로그인이 필요합니다."}), 401)

    user = User.query.get(uid)
    if not user:
        return None, (jsonify({"error": "사용자를 찾을 수 없습니다."}), 404)

    return user, None


# ─────────────────────────────
# 안전 증가 함수 (핵심)
# ─────────────────────────────
def _inc(stat, field, delta=1):
    current = getattr(stat, field) or 0
    setattr(stat, field, current + delta)


def _dec(stat, field):
    current = getattr(stat, field) or 0
    setattr(stat, field, max(0, current - 1))


# ─────────────────────────────
# 투표
# ─────────────────────────────
@votes_bp.route("/", methods=["POST"])
def cast_vote():
    user, err = _require_login()
    if err:
        return err

    data = request.get_json(silent=True) or {}
    bill_id = (data.get("bill_id") or "").strip()
    vote_type = (data.get("vote_type") or "").strip()

    if not bill_id:
        return jsonify({"error": "bill_id가 필요합니다."}), 400

    if vote_type not in VALID_TYPES:
        return jsonify({"error": "vote_type은 agree/disagree/neutral 중 하나여야 합니다."}), 400

    bill = fetch_bill_detail(bill_id)
    bill_name = bill["BILL_NAME"] if bill else ""

    existing = Vote.query.filter_by(user_id=user.id, bill_id=bill_id).first()

    # ─────────────────────────────
    # VoteStat 가져오기 or 생성
    # ─────────────────────────────
    stat = VoteStat.query.get(bill_id)
    if not stat:
        stat = VoteStat(bill_id=bill_id, bill_name=bill_name)
        db.session.add(stat)

    # ─────────────────────────────
    # 1) 기존 투표 있음
    # ─────────────────────────────
    if existing:
        old_type = existing.vote_type

        # 같은 투표 → 취소
        if old_type == vote_type:
            _dec(stat, vote_type)
            db.session.delete(existing)
            db.session.commit()

            return jsonify({
                "action": "cancelled",
                "vote_type": None,
                "stats": stat.to_dict()
            })

        # 다른 투표 → 변경
        _dec(stat, old_type)
        _inc(stat, vote_type)

        existing.vote_type = vote_type
        db.session.commit()

        return jsonify({
            "action": "changed",
            "vote_type": vote_type,
            "stats": stat.to_dict()
        })

    # ─────────────────────────────
    # 2) 새 투표
    # ─────────────────────────────
    vote = Vote(
        user_id=user.id,
        bill_id=bill_id,
        bill_name=bill_name,
        vote_type=vote_type
    )

    db.session.add(vote)

    _inc(stat, vote_type)

    # 경험치
    user.xp = (user.xp or 0) + Config.XP_VOTE

    db.session.commit()

    return jsonify({
        "action": "voted",
        "vote_type": vote_type,
        "xp_gained": Config.XP_VOTE,
        "stats": stat.to_dict()
    }), 201


# ─────────────────────────────
# 내 투표 조회 + 성향 분석
# ─────────────────────────────
@votes_bp.route("/my", methods=["GET"])
def my_votes():
    user, err = _require_login()
    if err:
        return err

    votes = Vote.query.filter_by(user_id=user.id)\
        .order_by(Vote.created_at.desc()).all()

    tendency = {"agree": 0, "disagree": 0, "neutral": 0}
    cat_map = {}

    for v in votes:
        tendency[v.vote_type] = tendency.get(v.vote_type, 0) + 1

        bill = fetch_bill_detail(v.bill_id)
        if bill:
            cat = bill.get("CATEGORY", "일반")
            cat_map.setdefault(cat, {"agree": 0, "disagree": 0, "neutral": 0})
            cat_map[cat][v.vote_type] += 1

    total = sum(tendency.values()) or 1

    tendency_pct = {
        k: round(v / total * 100, 1)
        for k, v in tendency.items()
    }

    return jsonify({
        "votes": [v.to_dict() for v in votes],
        "tendency": tendency,
        "tendency_pct": tendency_pct,
        "category_tendency": cat_map,
        "total": len(votes),
    })