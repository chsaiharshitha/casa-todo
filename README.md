# CASA — Full-Stack To-Do Web Application

**CASA** is a full-stack task management web application built with a **Python Flask** backend and a **React (Vite)** frontend. It supports secure Google Sign-In, JWT-protected REST APIs, full CRUD task management, date-based task views, and built-in GDPR personalization consent controls.

## Features
* **Authentication & Security:** Google OAuth 2.0 login paired with JSON Web Token (JWT) session authorization.
* **Full Task CRUD:** Create, read, update, complete, and delete tasks with titles, category tags (e.g., `home`, `college`), and due dates.
* **Smart Views & Calendar Filtering:**
  * **All:** Complete list of active and completed tasks.
  * **Today:** Focused daily agenda grouped by tag.
  * **Upcoming:** Interactive monthly/yearly calendar picker to filter tasks by due date.
  * **Me (Profile & GDPR):** User profile management with an explicit, revocable GDPR opt-in/opt-out toggle for data personalization.

## Tech Stack
* **Backend:** Python, Flask, Flask-SQLAlchemy, Flask-Migrate, PyJWT
* **Frontend:** React, Vite, JavaScript/TypeScript, CSS
* **Authentication:** Google OAuth 2.0 (`GOOGLE_CLIENT_ID`)
* **Database:** Relational SQL database via `DATABASE_URL`

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/todos` | Create a new to-do item (title, tag, due date) |
| `GET` | `/todos` | Retrieve all to-do items for the authenticated user |
| `PUT` | `/todos/<id>` | Update an existing to-do item or toggle completion |
| `DELETE` | `/todos/<id>` | Delete a to-do item |
| `GET` | `/todos/today` | Retrieve tasks due on the current date |
| `GET` | `/todos/upcoming?on=YYYY-MM-DD` | Retrieve tasks scheduled for a selected date |
| `PUT` | `/me/personalization` | Update GDPR personalization opt-in/opt-out consent |

## Project Structure
```text
casa-todo-flask-react/
├── backend/
│   ├── app.py                  # Flask application entry point & REST routes
│   ├── migrations/             # Database migration scripts
│   └── requirements.txt        # Python dependencies
├── frontend/
│   ├── src/                    # React components (All, Today, Upcoming, Me)
│   └── package.json            # Node/Vite dependencies
├── docs/
│   └── gdpr_architecture.md    # GDPR & personalization API compliance report
└── README.md
