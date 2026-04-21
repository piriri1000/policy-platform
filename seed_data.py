"""
DB 초기화 및 더미 데이터 주입 스크립트
실행: python seed_data.py
"""
from app import create_app
from extensions import db, bcrypt
from models import User, Vote, VoteStat

app = create_app()

DEMO_USERS = [
    {"username": "admin",  "email": "admin@policyvote.kr", "password": "admin1234", "age_group": "30대", "region": "서울", "xp": 240},
    {"username": "minjun", "email": "minjun@example.com",  "password": "pass1234",  "age_group": "20대", "region": "경기", "xp": 50},
    {"username": "seoyeon","email": "seoyeon@example.com", "password": "pass1234",  "age_group": "40대", "region": "부산", "xp": 110},
]

DEMO_STATS = [
    ("PRC_DUMMY001", "청년 주거 지원에 관한 특별법안",                  128, 34, 18),
    ("PRC_DUMMY002", "재생에너지 전환 촉진 및 탄소중립 실현에 관한 법률안", 87, 95, 22),
    ("PRC_DUMMY003", "공립유치원 무상교육 전면 시행에 관한 유아교육법 개정안", 201,12,35),
    ("PRC_DUMMY004", "기본소득 시범 도입에 관한 사회보장기본법 개정안",    64, 78, 43),
    ("PRC_DUMMY005", "수도권광역급행철도 조기 완공에 관한 특별법안",      156, 41, 28),
    ("PRC_DUMMY006", "1회용 플라스틱 전면 금지에 관한 법률안",           113, 67, 15),
    ("PRC_DUMMY007", "중소기업 디지털 전환 지원 확대법안",                92, 38, 20),
    ("PRC_DUMMY008", "노인 장기요양보험 급여 확대 법률안",               178, 23, 44),
    ("PRC_DUMMY009", "반려동물 의료비 부담 경감법안",                    134, 56, 31),
    ("PRC_DUMMY010", "인공지능 기본법 제정안",                           88, 72, 19),
]

with app.app_context():
    db.drop_all()
    db.create_all()
    print("DB tables created")

    users = []
    for u in DEMO_USERS:
        user = User(
            username=u["username"], email=u["email"],
            password_hash=bcrypt.generate_password_hash(u["password"]).decode(),
            age_group=u["age_group"], region=u["region"], xp=u["xp"],
        )
        db.session.add(user)
        users.append(user)
    db.session.flush()

    for bill_id, name, ag, dg, nt in DEMO_STATS:
        db.session.add(VoteStat(bill_id=bill_id, bill_name=name, agree=ag, disagree=dg, neutral=nt))

    admin = users[0]
    for bid, vtype in [("PRC_DUMMY001","agree"),("PRC_DUMMY002","disagree"),
                       ("PRC_DUMMY003","agree"),("PRC_DUMMY004","neutral"),
                       ("PRC_DUMMY005","agree"),("PRC_DUMMY007","agree")]:
        db.session.add(Vote(user_id=admin.id, bill_id=bid, bill_name="", vote_type=vtype))

    db.session.commit()
    print("Seed complete. Accounts: admin/admin1234, minjun/pass1234, seoyeon/pass1234")
