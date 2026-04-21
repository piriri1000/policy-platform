"""인증 API - 회원가입 / 로그인 / 로그아웃 / 내 정보"""
from flask import Blueprint, request, jsonify, session
from extensions import db, bcrypt
from models import User
from config import Config

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


def _current_user():
    uid = session.get("user_id")
    return User.query.get(uid) if uid else None


def login_required(f):
    from functools import wraps
    @wraps(f)
    def decorated(*args, **kwargs):
        if not session.get("user_id"):
            return jsonify({"error": "로그인이 필요합니다."}), 401
        return f(*args, **kwargs)
    return decorated


@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json(silent=True) or {}
    username  = (data.get("username") or "").strip()
    email     = (data.get("email") or "").strip()
    password  = data.get("password", "")
    age_group = data.get("age_group", "")
    region    = data.get("region", "")

    if not username or not email or not password:
        return jsonify({"error": "username, email, password는 필수입니다."}), 400
    if len(password) < 6:
        return jsonify({"error": "비밀번호는 6자 이상이어야 합니다."}), 400
    if User.query.filter_by(username=username).first():
        return jsonify({"error": "이미 사용 중인 사용자명입니다."}), 409
    if User.query.filter_by(email=email).first():
        return jsonify({"error": "이미 사용 중인 이메일입니다."}), 409

    user = User(
        username=username,
        email=email,
        password_hash=bcrypt.generate_password_hash(password).decode(),
        age_group=age_group,
        region=region,
        xp=Config.XP_LOGIN,
    )
    db.session.add(user)
    db.session.commit()
    session["user_id"] = user.id
    return jsonify({"message": "회원가입 성공!", "user": user.to_dict()}), 201


@auth_bp.route("/login", methods=["POST"])
def login():
    data     = request.get_json(silent=True) or {}
    username = (data.get("username") or "").strip()
    password = data.get("password", "")

    user = User.query.filter_by(username=username).first()
    if not user or not bcrypt.check_password_hash(user.password_hash, password):
        return jsonify({"error": "사용자명 또는 비밀번호가 올바르지 않습니다."}), 401

    # 로그인 보너스 XP
    user.xp += Config.XP_LOGIN
    db.session.commit()
    session["user_id"] = user.id
    return jsonify({"message": f"{user.username}님, 환영합니다!", "user": user.to_dict()})


@auth_bp.route("/logout", methods=["POST"])
def logout():
    session.pop("user_id", None)
    return jsonify({"message": "로그아웃 되었습니다."})


@auth_bp.route("/me", methods=["GET"])
def me():
    user = _current_user()
    if not user:
        return jsonify({"logged_in": False}), 200
    return jsonify({"logged_in": True, "user": user.to_dict()})
