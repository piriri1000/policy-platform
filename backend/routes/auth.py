from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from extensions import db
from models import User

auth_bp = Blueprint('auth', __name__)


@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json()

    if not data or not all(k in data for k in ['username', 'email', 'password']):
        return jsonify({'error': '필수 항목을 모두 입력해주세요.'}), 400

    if User.query.filter_by(username=data['username']).first():
        return jsonify({'error': '이미 사용 중인 아이디입니다.'}), 409

    if User.query.filter_by(email=data['email']).first():
        return jsonify({'error': '이미 사용 중인 이메일입니다.'}), 409

    user = User(username=data['username'], email=data['email'])
    user.set_password(data['password'])
    db.session.add(user)
    db.session.commit()

    access_token = create_access_token(identity=str(user.id))
    return jsonify({
        'message': '회원가입 성공!',
        'access_token': access_token,
        'user': user.to_dict()
    }), 201


@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json()

    if not data or not all(k in data for k in ['username', 'password']):
        return jsonify({'error': '아이디와 비밀번호를 입력해주세요.'}), 400

    user = User.query.filter_by(username=data['username']).first()

    if not user or not user.check_password(data['password']):
        return jsonify({'error': '아이디 또는 비밀번호가 올바르지 않습니다.'}), 401

    access_token = create_access_token(identity=str(user.id))
    return jsonify({
        'message': '로그인 성공!',
        'access_token': access_token,
        'user': user.to_dict()
    })


@auth_bp.route('/me', methods=['GET'])
@jwt_required()
def me():
    user_id = int(get_jwt_identity())
    user = User.query.get_or_404(user_id)
    return jsonify({'user': user.to_dict()})


@auth_bp.route('/profile', methods=['GET'])
@jwt_required()
def profile():
    """사용자 프로필 + 투표 성향 분석"""
    user_id = int(get_jwt_identity())
    user = User.query.get_or_404(user_id)

    from models import Vote, Policy
    votes = Vote.query.filter_by(user_id=user_id).all()

    category_analysis = {}
    for vote in votes:
        policy = Policy.query.get(vote.policy_id)
        if policy:
            cat = policy.category
            if cat not in category_analysis:
                category_analysis[cat] = {'agree': 0, 'disagree': 0, 'neutral': 0}
            category_analysis[cat][vote.vote_type] += 1

    return jsonify({
        'user': user.to_dict(),
        'vote_count': len(votes),
        'category_analysis': category_analysis
    })
