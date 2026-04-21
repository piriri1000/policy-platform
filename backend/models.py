from extensions import db
from datetime import datetime
from werkzeug.security import generate_password_hash, check_password_hash


class User(db.Model):
    __tablename__ = 'users'

    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    xp = db.Column(db.Integer, default=0)
    level = db.Column(db.Integer, default=1)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    votes = db.relationship('Vote', backref='user', lazy=True)

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

    def add_xp(self, amount):
        self.xp += amount
        # Level up every 100 XP
        self.level = (self.xp // 100) + 1

    def to_dict(self):
        return {
            'id': self.id,
            'username': self.username,
            'email': self.email,
            'xp': self.xp,
            'level': self.level,
            'created_at': self.created_at.isoformat()
        }


class Policy(db.Model):
    __tablename__ = 'policies'

    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    summary = db.Column(db.Text, nullable=False)
    content = db.Column(db.Text, nullable=False)
    category = db.Column(db.String(50), nullable=False)
    tags = db.Column(db.String(200), default='')
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    votes = db.relationship('Vote', backref='policy', lazy=True)

    def vote_counts(self):
        agree = Vote.query.filter_by(policy_id=self.id, vote_type='agree').count()
        disagree = Vote.query.filter_by(policy_id=self.id, vote_type='disagree').count()
        neutral = Vote.query.filter_by(policy_id=self.id, vote_type='neutral').count()
        return {'agree': agree, 'disagree': disagree, 'neutral': neutral}

    def to_dict(self, include_votes=False):
        data = {
            'id': self.id,
            'title': self.title,
            'summary': self.summary,
            'content': self.content,
            'category': self.category,
            'tags': self.tags.split(',') if self.tags else [],
            'created_at': self.created_at.isoformat(),
        }
        if include_votes:
            data['votes'] = self.vote_counts()
        return data


class Vote(db.Model):
    __tablename__ = 'votes'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    policy_id = db.Column(db.Integer, db.ForeignKey('policies.id'), nullable=False)
    vote_type = db.Column(db.String(20), nullable=False)  # 'agree', 'disagree', 'neutral'
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    __table_args__ = (db.UniqueConstraint('user_id', 'policy_id', name='unique_user_policy_vote'),)

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'policy_id': self.policy_id,
            'vote_type': self.vote_type,
            'created_at': self.created_at.isoformat()
        }
