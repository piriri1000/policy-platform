from datetime import datetime
from extensions import db


class User(db.Model):
    __tablename__ = "users"
    id            = db.Column(db.Integer, primary_key=True)
    username      = db.Column(db.String(80),  unique=True, nullable=False)
    email         = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    age_group     = db.Column(db.String(20),  default="")
    region        = db.Column(db.String(50),  default="")
    xp            = db.Column(db.Integer, default=0)
    created_at    = db.Column(db.DateTime, default=datetime.utcnow)

    votes    = db.relationship("Vote",    backref="user", lazy="dynamic")
    comments = db.relationship("Comment", backref="user", lazy="dynamic")

    def get_level_info(self):
        from config import Config
        thresholds = Config.LEVEL_THRESHOLDS
        names      = Config.LEVEL_NAMES
        level = 0
        for i, t in enumerate(thresholds):
            if self.xp >= t:
                level = i
        next_xp  = thresholds[level + 1] if level < len(thresholds) - 1 else thresholds[-1]
        prev_xp  = thresholds[level]
        progress = min(100, int((self.xp - prev_xp) / max(next_xp - prev_xp, 1) * 100))
        return {"level": level, "name": names[level], "xp": self.xp,
                "next_xp": next_xp, "progress": progress}

    def to_dict(self):
        info = self.get_level_info()
        return {
            "id": self.id, "username": self.username, "email": self.email,
            "age_group": self.age_group, "region": self.region,
            "xp": self.xp, "level": info["level"], "level_name": info["name"],
            "next_xp": info["next_xp"], "progress": info["progress"],
            "created_at": self.created_at.strftime("%Y-%m-%d"),
        }


class Vote(db.Model):
    __tablename__  = "votes"
    id             = db.Column(db.Integer, primary_key=True)
    user_id        = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    bill_id        = db.Column(db.String(50), nullable=False)
    bill_name      = db.Column(db.String(300), default="")
    vote_type      = db.Column(db.String(10), nullable=False)
    created_at     = db.Column(db.DateTime, default=datetime.utcnow)
    __table_args__ = (db.UniqueConstraint("user_id", "bill_id"),)

    def to_dict(self):
        return {"id": self.id, "bill_id": self.bill_id, "bill_name": self.bill_name,
                "vote_type": self.vote_type,
                "created_at": self.created_at.strftime("%Y-%m-%d")}


class VoteStat(db.Model):
    __tablename__ = "vote_stats"
    bill_id    = db.Column(db.String(50), primary_key=True)
    bill_name  = db.Column(db.String(300), default="")
    agree      = db.Column(db.Integer, default=0)
    disagree   = db.Column(db.Integer, default=0)
    neutral    = db.Column(db.Integer, default=0)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    @property
    def total(self):
        return self.agree + self.disagree + self.neutral

    def pct(self):
        t = self.total or 1
        return {"agree": round(self.agree/t*100,1),
                "disagree": round(self.disagree/t*100,1),
                "neutral": round(self.neutral/t*100,1),
                "total": self.total}

    def to_dict(self):
        p = self.pct()
        return {"bill_id": self.bill_id, "bill_name": self.bill_name,
                "agree": self.agree, "disagree": self.disagree, "neutral": self.neutral,
                "total": self.total, "agree_pct": p["agree"],
                "disagree_pct": p["disagree"], "neutral_pct": p["neutral"]}


class Comment(db.Model):
    __tablename__ = "comments"
    id         = db.Column(db.Integer, primary_key=True)
    user_id    = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    bill_id    = db.Column(db.String(50), nullable=False)
    content    = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {"id": self.id, "username": self.user.username,
                "content": self.content,
                "created_at": self.created_at.strftime("%Y-%m-%d %H:%M")}


class AICache(db.Model):
    __tablename__ = "ai_cache"
    id         = db.Column(db.Integer, primary_key=True)
    cache_key  = db.Column(db.String(200), unique=True, nullable=False)
    result     = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
