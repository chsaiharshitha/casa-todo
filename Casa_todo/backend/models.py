from datetime import datetime
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()

class User(db.Model):
    __tablename__ = "users"
    __table_args__ = (
        db.UniqueConstraint("partner_user_id", name="uq_users_partner_user_id"),
    )

    id = db.Column(db.Integer, primary_key=True)
    google_sub = db.Column(db.String(64), nullable=False, unique=True)
    email = db.Column(db.String(255), nullable=False, unique=True)
    name = db.Column(db.String(255), nullable=True)
    picture = db.Column(db.Text, nullable=True)

    # GDPR / Personalization fields
    partner_user_id = db.Column(db.String(64), nullable=True)
    personalization_opt_in = db.Column(db.Boolean, nullable=False, default=False)
    personalization_opt_in_at = db.Column(db.DateTime, nullable=True)
    personalization_opt_out_at = db.Column(db.DateTime, nullable=True)

    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)

    def to_dict(self):
        data = {}
        data["id"] = self.id
        data["google_sub"] = self.google_sub
        data["email"] = self.email
        data["name"] = self.name
        data["picture"] = self.picture
        data["partner_user_id"] = self.partner_user_id
        data["personalization_opt_in"] = self.personalization_opt_in
        data["personalization_opt_in_at"] = (
            self.personalization_opt_in_at.isoformat()
            if self.personalization_opt_in_at
            else None
        )
        data["personalization_opt_out_at"] = (
            self.personalization_opt_out_at.isoformat()
            if self.personalization_opt_out_at
            else None
        )
        data["created_at"] = self.created_at.isoformat()
        return data


class Todo(db.Model):
    __tablename__ = "todos"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)

    title = db.Column(db.String(180), nullable=False)
    tag = db.Column(db.String(50), nullable=True)

    due_date = db.Column(db.DateTime, nullable=True)

    is_completed = db.Column(db.Boolean, nullable=False, default=False)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)

    user = db.relationship("User", backref="todos")

    def to_dict(self):
        data = {}
        data["id"] = self.id
        data["user_id"] = self.user_id
        data["title"] = self.title
        data["tag"] = self.tag
        data["due_date"] = self.due_date.isoformat() if self.due_date else None
        data["is_completed"] = self.is_completed
        data["created_at"] = self.created_at.isoformat()
        return data