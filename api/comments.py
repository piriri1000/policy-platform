"""댓글 API - 법안별 댓글 CRUD"""
from flask import Blueprint, request, jsonify, session
from extensions import db
from models import Comment, User
from config import Config

comments_bp = Blueprint("comments", __name__, url_prefix="/api/comments")


def _current_user():
    uid = session.get("user_id")
    return User.query.get(uid) if uid else None


@comments_bp.route("/<bill_id>", methods=["GET"])
def get_comments(bill_id):
    page = request.args.get("page", 1, type=int)
    size = min(request.args.get("size", 20, type=int), 50)
    total = Comment.query.filter_by(bill_id=bill_id).count()
    comments = (Comment.query
                .filter_by(bill_id=bill_id)
                .order_by(Comment.created_at.desc())
                .offset((page - 1) * size).limit(size).all())
    return jsonify({
        "comments": [c.to_dict() for c in comments],
        "total": total, "page": page, "size": size,
    })


@comments_bp.route("/<bill_id>", methods=["POST"])
def post_comment(bill_id):
    user = _current_user()
    if not user:
        return jsonify({"error": "로그인이 필요합니다."}), 401

    data = request.get_json(silent=True) or {}
    content = (data.get("content") or "").strip()
    if not content:
        return jsonify({"error": "내용을 입력해주세요."}), 400
    if len(content) > 500:
        return jsonify({"error": "댓글은 500자 이내여야 합니다."}), 400

    comment = Comment(user_id=user.id, bill_id=bill_id, content=content)
    db.session.add(comment)
    # XP 적립
    user.xp += Config.XP_COMMENT
    db.session.commit()
    return jsonify({
        "comment": comment.to_dict(),
        "xp_gained": Config.XP_COMMENT,
        "message": "댓글이 등록되었습니다.",
    }), 201


@comments_bp.route("/<int:comment_id>", methods=["DELETE"])
def delete_comment(comment_id):
    user = _current_user()
    if not user:
        return jsonify({"error": "로그인이 필요합니다."}), 401
    comment = Comment.query.get(comment_id)
    if not comment:
        return jsonify({"error": "댓글을 찾을 수 없습니다."}), 404
    if comment.user_id != user.id:
        return jsonify({"error": "본인 댓글만 삭제할 수 있습니다."}), 403
    db.session.delete(comment)
    db.session.commit()
    return jsonify({"message": "댓글이 삭제되었습니다."})
