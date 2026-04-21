from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models import Vote, Policy, User

votes_bp = Blueprint('votes', __name__)

XP_PER_VOTE = 10


@votes_bp.route('', methods=['POST'])
@jwt_required()
def cast_vote():
    user_id = int(get_jwt_identity())
    data = request.get_json()

    if not data or not all(k in data for k in ['policy_id', 'vote_type']):
        return jsonify({'error': '정책 ID와 투표 유형을 입력해주세요.'}), 400

    if data['vote_type'] not in ['agree', 'disagree', 'neutral']:
        return jsonify({'error': '투표 유형은 agree, disagree, neutral 중 하나여야 합니다.'}), 400

    policy = Policy.query.get_or_404(data['policy_id'])
    user = User.query.get_or_404(user_id)

    existing_vote = Vote.query.filter_by(user_id=user_id, policy_id=data['policy_id']).first()
    xp_gained = 0

    if existing_vote:
        existing_vote.vote_type = data['vote_type']
    else:
        vote = Vote(user_id=user_id, policy_id=data['policy_id'], vote_type=data['vote_type'])
        db.session.add(vote)
        user.add_xp(XP_PER_VOTE)
        xp_gained = XP_PER_VOTE

    db.session.commit()

    return jsonify({
        'message': '투표가 완료되었습니다!',
        'votes': policy.vote_counts(),
        'xp_gained': xp_gained,
        'user': user.to_dict()
    })


@votes_bp.route('/my', methods=['GET'])
@jwt_required()
def my_votes():
    user_id = int(get_jwt_identity())
    votes = Vote.query.filter_by(user_id=user_id).all()
    return jsonify({'votes': [v.to_dict() for v in votes]})


@votes_bp.route('/policy/<int:policy_id>', methods=['GET'])
def get_policy_votes(policy_id):
    policy = Policy.query.get_or_404(policy_id)
    return jsonify({'votes': policy.vote_counts()})
