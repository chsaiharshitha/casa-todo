import os
from functools import wraps
from datetime import datetime, date, time
import uuid

from flask import Flask, request, jsonify
from flask_migrate import Migrate
from flask_cors import CORS

import jwt
from dotenv import load_dotenv
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token

from models import db, User, Todo

load_dotenv()

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "*"}}, supports_credentials=True)

# Configuration
app.config["SQLALCHEMY_DATABASE_URI"] = os.getenv("DATABASE_URL", "sqlite:///todo.db")
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

JWT_SECRET = os.getenv("JWT_SECRET", "jwt-secret")
GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "")

# Init extensions
db.init_app(app)
migrate = Migrate(app, db)

# Helpers
def bad_request_decorator(message):
    return jsonify({"error": message}), 400

def unauthorized_decorator(message):
    return jsonify({"error": message}), 401

def get_json():
    # Check if request is a JSON.
    if not request.is_json:
        return None
    return request.get_json(silent=True)

def normalize_tag(tag):
    if tag is None:
        return None
    return tag.strip().lower()

def parse_iso_datetime(value):
    if value is None:
        return None

    if not isinstance(value, str):
        return None

    s = value.strip()
    if not s:
        return None

    if s.endswith("Z"):
        s = s[:-1] + "+00:00"

    try:
        return datetime.fromisoformat(s)
    except Exception:
        return None

def parse_yyyy_mm_dd(value):
    if value is None:
        return None
    if not isinstance(value, str):
        return None
    s = value.strip()
    if not s:
        return None
    try:
        return datetime.strptime(s, "%Y-%m-%d").date()
    except Exception:
        return None

def ensure_partner_user_id(user):
    
    if getattr(user, "partner_user_id", None):
        return

    
    candidate = uuid.uuid4().hex  # 32 chars
    exists = User.query.filter_by(partner_user_id=candidate).first()
    if not exists:
        user.partner_user_id = candidate
        return

    # More Randomness if the Id exists
    user.partner_user_id = uuid.uuid4().hex + uuid.uuid4().hex

def create_access_token(user):
    payload = {"user_id": user.id}
    token = jwt.encode(payload, JWT_SECRET, algorithm="HS256")
    return token

def get_bearer_token():
    auth = request.headers.get("Authorization", "")
    if not auth:
        return None
    parts = auth.split(" ")
    if len(parts) != 2:
        return None
    if parts[0].lower() != "bearer":
        return None
    return parts[1].strip()

def decode_access_token(token):
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
        return payload
    except Exception:
        return None

# Middleware - Using token
def require_auth(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        token = get_bearer_token()
        if not token:
            return unauthorized_decorator("Missing bearer token")

        payload = decode_access_token(token)
        if not payload:
            return unauthorized_decorator("Invalid token")

        user_id = payload.get("user_id")
        if not user_id:
            return unauthorized_decorator("Invalid token payload")

        user = User.query.get(user_id)
        if not user:
            return unauthorized_decorator("User not found")

        request.current_user = user
        return fn(*args, **kwargs)

    return wrapper

# Auth APIs (Google Login)
@app.route("/auth/google", methods=["POST"])
def auth_google():
    data = get_json()
    if data is None:
        return bad_request_decorator("Expected JSON body")

    token = data.get("id_token")
    if not token or not isinstance(token, str):
        return bad_request_decorator("id_token is required")

    if not GOOGLE_CLIENT_ID:
        return jsonify({"error": "server_misconfigured", "details": "Missing GOOGLE_CLIENT_ID"}), 500

    try:
        idinfo = google_id_token.verify_oauth2_token(
            token,
            google_requests.Request(),
            GOOGLE_CLIENT_ID
        )
    except Exception:
        return unauthorized_decorator("Google token verification failed")

    google_sub = idinfo.get("sub")
    email = idinfo.get("email")
    name = idinfo.get("name")
    picture = idinfo.get("picture")

    if not google_sub or not email:
        return unauthorized_decorator("Google token missing required fields")

    user = User.query.filter_by(google_sub=google_sub).first()
    if not user:
        user = User(google_sub=google_sub, email=email, name=name, picture=picture)
        db.session.add(user)
    else:
        user.email = email
        user.name = name
        user.picture = picture

    # Ensure stable pseudonymous partner id exists
    ensure_partner_user_id(user)

    db.session.commit()

    api_token = create_access_token(user)
    return jsonify({"token": api_token, "user": user.to_dict()}), 200

@app.route("/me", methods=["GET"])
@require_auth
def me():
    return jsonify(request.current_user.to_dict())

@app.route("/me/personalization", methods=["PUT"])
@require_auth
def update_personalization():
    data = get_json()
    if data is None:
        return bad_request_decorator("Expected JSON body")

    if "personalization_opt_in" not in data:
        return bad_request_decorator("personalization_opt_in is required")

    opt_in = data.get("personalization_opt_in")
    if not isinstance(opt_in, bool):
        return bad_request_decorator("personalization_opt_in must be boolean")

    user = request.current_user

    # Ensure partner id exists (in case of older accounts)
    ensure_partner_user_id(user)

    now = datetime.utcnow()

    if opt_in is True:
        user.personalization_opt_in = True
        if not user.personalization_opt_in_at:
            user.personalization_opt_in_at = now
        user.personalization_opt_out_at = None
    else:
        user.personalization_opt_in = False
        user.personalization_opt_out_at = now

    db.session.commit()
    return jsonify(user.to_dict())

# Todo APIs
@app.route("/todos", methods=["POST"])
@require_auth
def create_todo():
    data = get_json()
    if data is None:
        return bad_request_decorator("Expected JSON body")

    title = data.get("title", "")
    if not isinstance(title, str):
        return bad_request_decorator("title must be a string")

    title = title.strip()
    if not title:
        return bad_request_decorator("title is required")
    if len(title) > 180:
        return bad_request_decorator("title too long (max 180)")

    tag = data.get("tag")
    if tag is not None:
        if not isinstance(tag, str):
            return bad_request_decorator("tag must be a string")
        tag = normalize_tag(tag)
        if len(tag) > 50:
            return bad_request_decorator("tag too long (max 50)")

    due_date_raw = data.get("due_date")
    due_date = None
    if due_date_raw is not None:
        due_date = parse_iso_datetime(due_date_raw)
        if due_date is None:
            return bad_request_decorator("due_date must be an ISO datetime string (e.g. 2025-12-16T10:30:00Z)")

    todo = Todo(
        user_id=request.current_user.id,
        title=title,
        tag=tag,
        due_date=due_date
    )

    db.session.add(todo)
    db.session.commit()

    return jsonify(todo.to_dict()), 201

@app.route("/todos", methods=["GET"])
@require_auth
def list_todos():
    q = Todo.query.filter(Todo.user_id == request.current_user.id)

    completed = request.args.get("completed")
    if completed is not None:
        c = completed.lower()
        if c in ("true", "1", "yes"):
            q = q.filter(Todo.is_completed.is_(True))
        elif c in ("false", "0", "no"):
            q = q.filter(Todo.is_completed.is_(False))

    tag = request.args.get("tag")
    if tag:
        tag = normalize_tag(tag)
        q = q.filter(Todo.tag == tag)

    todos = q.order_by(Todo.created_at.desc()).all()

    out = []
    for t in todos:
        out.append(t.to_dict())

    return jsonify(out)

@app.route("/todos/<todo_id>", methods=["GET"])
@require_auth
def get_todo(todo_id):
    todo = Todo.query.filter_by(id=todo_id, user_id=request.current_user.id).first()
    if not todo:
        return jsonify({"error": "not_found"}), 404
    return jsonify(todo.to_dict())

@app.route("/todos/<todo_id>", methods=["PUT"])
@require_auth
def update_todo(todo_id):
    todo = Todo.query.filter_by(id=todo_id, user_id=request.current_user.id).first()
    if not todo:
        return jsonify({"error": "not_found"}), 404

    data = get_json()
    if data is None:
        return bad_request_decorator("Expected JSON body")

    if "title" in data:
        title = data["title"]
        if not isinstance(title, str):
            return bad_request_decorator("title must be a string")
        title = title.strip()
        if not title:
            return bad_request_decorator("title cannot be empty")
        if len(title) > 180:
            return bad_request_decorator("title too long (max 180)")
        todo.title = title

    if "is_completed" in data:
        is_completed = data["is_completed"]
        if not isinstance(is_completed, bool):
            return bad_request_decorator("is_completed must be boolean")
        todo.is_completed = is_completed

    if "tag" in data:
        tag = data["tag"]
        if tag is not None:
            if not isinstance(tag, str):
                return bad_request_decorator("tag must be a string")
            tag = normalize_tag(tag)
            if len(tag) > 50:
                return bad_request_decorator("tag too long (max 50)")
        todo.tag = tag

    if "due_date" in data:
        due_date_raw = data["due_date"]
        if due_date_raw is None:
            todo.due_date = None
        else:
            due_date = parse_iso_datetime(due_date_raw)
            if due_date is None:
                return bad_request_decorator("due_date must be an ISO datetime string (e.g. 2025-12-16T10:30:00Z)")
            todo.due_date = due_date

    db.session.commit()
    return jsonify(todo.to_dict())

@app.route("/todos/<todo_id>", methods=["DELETE"])
@require_auth
def delete_todo(todo_id):
    todo = Todo.query.filter_by(id=todo_id, user_id=request.current_user.id).first()
    if not todo:
        return jsonify({"error": "not_found"}), 404

    db.session.delete(todo)
    db.session.commit()

    return jsonify({"deleted": True, "id": todo_id})

@app.route("/todos/today", methods=["GET"])
@require_auth
def today_todos():
    date_today = date.today()

    start = datetime.combine(date_today, time.min)
    end = datetime.combine(date_today, time.max)

    query = Todo.query.filter(Todo.user_id == request.current_user.id)
    query = query.filter(Todo.due_date.isnot(None))
    query = query.filter(Todo.due_date >= start)
    query = query.filter(Todo.due_date <= end)

    todos = query.order_by(Todo.due_date.asc()).all()

    out = []
    for t in todos:
        out.append(t.to_dict())
    return jsonify(out)

@app.route("/todos/upcoming", methods=["GET"])
@require_auth
def upcoming_todos():
    # Required: date to filter on (YYYY-MM-DD)
    on_q = request.args.get("on")
    if not on_q:
        return bad_request_decorator("on is required (YYYY-MM-DD), e.g. /todos/upcoming?on=2025-12-20")

    d = parse_yyyy_mm_dd(on_q)
    if d is None:
        return bad_request_decorator("on must be YYYY-MM-DD (e.g. 2025-12-20)")

    start = datetime.combine(d, time.min)
    end = datetime.combine(d, time.max)

    # Filter by start of the day and End of the day
    q = Todo.query.filter(Todo.user_id == request.current_user.id)
    q = q.filter(Todo.due_date.isnot(None))
    q = q.filter(Todo.due_date >= start)
    q = q.filter(Todo.due_date <= end)

    todos = q.order_by(Todo.due_date.asc()).all()

    out = []
    for t in todos:
        out.append(t.to_dict())
    return jsonify(out)

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=4000, debug=True)