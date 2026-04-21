"""
PolicyVote - AI 기반 참여형 민주주의 플랫폼
완전 실행 안정 버전 (static 경로 + 라우팅 수정)
"""

import os
from flask import Flask, send_from_directory, jsonify
from dotenv import load_dotenv
load_dotenv()

from config import Config
from extensions import db, bcrypt, cors


# ─────────────────────────────────────────────
# 절대경로 기준 (핵심 수정)
# ─────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(BASE_DIR, "static")


def create_app():
    app = Flask(
        __name__,
        static_folder=STATIC_DIR,
        static_url_path=""
    )

    app.config.from_object(Config)

    print("🔥 API KEY:", app.config["ASSEMBLY_API_KEY"])

    # ─────────────────────────────
    # Extensions
    # ─────────────────────────────
    db.init_app(app)
    bcrypt.init_app(app)
    cors.init_app(app, supports_credentials=True)

    # ─────────────────────────────
    # Blueprints
    # ─────────────────────────────
    from api.auth import auth_bp
    from api.policies import policies_bp
    from api.votes import votes_bp
    from api.ai_routes import ai_bp
    from api.comments import comments_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(policies_bp)
    app.register_blueprint(votes_bp)
    app.register_blueprint(ai_bp)
    app.register_blueprint(comments_bp)

    # ─────────────────────────────
    # HTML ROUTES (중요)
    # ─────────────────────────────
    @app.route("/")
    def index():
        return app.send_static_file("index.html")

    @app.route("/login")
    def login():
        return app.send_static_file("login.html")

    @app.route("/register")
    def register():
        return app.send_static_file("register.html")

    @app.route("/policy")
    def policy():
        return app.send_static_file("policy.html")

    @app.route("/profile")
    def profile():
        return app.send_static_file("profile.html")

    # ─────────────────────────────
    # Health Check
    # ─────────────────────────────
    @app.route("/health")
    def health():
        return jsonify({"status": "ok"})

    # ─────────────────────────────
    # Error Handler
    # ─────────────────────────────
    @app.errorhandler(404)
    def not_found(e):
        return jsonify({"error": "not found"}), 404

    @app.errorhandler(500)
    def server_error(e):
        db.session.rollback()
        return jsonify({"error": "server error"}), 500

    # ─────────────────────────────
    # DB 초기화
    # ─────────────────────────────
    with app.app_context():
        db.create_all()

    return app


# ─────────────────────────────────────────────
# 실행
# ─────────────────────────────────────────────
app = create_app()

if __name__ == "__main__":
    print("\n==============================")
    print(" PolicyVote 서버 실행")
    print(" http://localhost:5000")
    print("==============================\n")

    app.run(
        host="0.0.0.0",
        port=5000,
        debug=True
    )
