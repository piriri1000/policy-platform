from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, verify_jwt_in_request
from extensions import db
from models import Policy, Vote

policies_bp = Blueprint('policies', __name__)


@policies_bp.route('', methods=['GET'])
def get_policies():
    category = request.args.get('category')
    search = request.args.get('search', '')

    query = Policy.query
    if category and category != 'all':
        query = query.filter_by(category=category)
    if search:
        query = query.filter(Policy.title.contains(search) | Policy.summary.contains(search))

    policies = query.order_by(Policy.created_at.desc()).all()

    # Check if user is logged in to show their vote
    user_id = None
    try:
        verify_jwt_in_request(optional=True)
        identity = get_jwt_identity()
        if identity:
            user_id = int(identity)
    except Exception:
        pass

    result = []
    for p in policies:
        d = p.to_dict(include_votes=True)
        if user_id:
            user_vote = Vote.query.filter_by(user_id=user_id, policy_id=p.id).first()
            d['user_vote'] = user_vote.vote_type if user_vote else None
        result.append(d)

    return jsonify({'policies': result})


@policies_bp.route('/<int:policy_id>', methods=['GET'])
def get_policy(policy_id):
    policy = Policy.query.get_or_404(policy_id)

    user_id = None
    try:
        verify_jwt_in_request(optional=True)
        identity = get_jwt_identity()
        if identity:
            user_id = int(identity)
    except Exception:
        pass

    d = policy.to_dict(include_votes=True)
    if user_id:
        user_vote = Vote.query.filter_by(user_id=user_id, policy_id=policy_id).first()
        d['user_vote'] = user_vote.vote_type if user_vote else None

    return jsonify({'policy': d})


@policies_bp.route('/categories', methods=['GET'])
def get_categories():
    categories = db.session.query(Policy.category).distinct().all()
    return jsonify({'categories': [c[0] for c in categories]})
