"""
DB 초기화 스크립트
실행: python init_db.py
"""
from app import app
from extensions import db

with app.app_context():
    db.create_all()
    print("✅ 데이터베이스 초기화 완료!")
    print("더미 데이터를 추가하려면: python seed_data.py")
