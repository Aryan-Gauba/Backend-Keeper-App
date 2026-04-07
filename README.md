# Keeper Backend API 🛡️
The server-side infrastructure for the Keeper App, optimized for secure data persistence and efficient user session management.

## 🚀 Deployment & Infrastructure
Host: Vercel (Serverless Functions)

Database: Neon PostgreSQL (Cloud-native / Serverless)

Environment: Node.js (ES Modules)

## 🛠️ Tech Stack & Security
Framework: Express.js

Database Driver: pg (node-postgres)

Authentication: JSON Web Tokens (JWT)

Security: * Password hashing with Bcrypt (Salt rounds: 10).

Protected routes via custom Authentication Middleware.

CORS whitelisting for authorized frontend origins.

Secure SSL/TLS database connections.

## 📡 API Endpoints
Authentication
POST /register - Create a new user account (hashes password before storage).

POST /login - Validates credentials and returns a Bearer Token.

Notes (Protected - Requires JWT)
GET /notes - Retrieves all notes linked to the authenticated user ID.

POST /notes - Stores a new note with a relational link to the user.

DELETE /notes/:id - Securely removes a note (verifies ownership before deletion).

## 🗄️ Relational Schema
The database utilizes a One-to-Many relationship between users and notes.

Constraint: ON DELETE CASCADE ensures that if a user account is removed, all associated notes are purged to maintain data integrity.

## 💻 Local Setup
Clone the repo and install dependencies:

Bash
```
npm install
```
Configure your .env variables:

Plaintext
```
DATABASE_URL=your_neon_connection_string
JWT_SECRET=your_secret_key
FRONTEND_URL=http://localhost:5173
```
Start the development server:

Bash
```
node server.js
```
