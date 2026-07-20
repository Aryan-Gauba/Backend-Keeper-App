// import 'dotenv/config';
// import express from 'express';
// import pkg from 'pg';
// const { Pool } = pkg;
// import bcrypt from 'bcrypt';
// import jwt from 'jsonwebtoken';
// import cors from 'cors';

// const app = express();

// // --- CORS CONFIGURATION ---
// const allowedOrigins = [
//     'http://localhost:5173', // Keep local Vite for development
//     process.env.FRONTEND_URL // Pulls from Vercel/Neon environment
// ];

// app.use(cors({
//     origin: function (origin, callback) {
//         // Allow requests with no origin (like mobile apps or curl)
//         if (!origin) return callback(null, true);
        
//         if (allowedOrigins.includes(origin)) {
//             return callback(null, true);
//         } else {
//             return callback(new Error('Not allowed by CORS'), false);
//         }
//     },
//     credentials: true
// }));

// app.use(express.json());

// // const pool = new Pool({
// //     user: process.env.DB_USER,
// //     host: process.env.DB_HOST,
// //     database: process.env.DB_DATABASE,
// //     password: process.env.DB_PASSWORD,
// //     port: process.env.DB_PORT,
// // });

// // Database Connection for Neon
// const pool = new Pool({
//   connectionString: process.env.POSTGRES_URL,
//   ssl: {
//     rejectUnauthorized: false // Required for some hosted PG providers like Neon/Render
//   }
// });

// // Middleware: Authenticate JWT
// const authenticateToken = (req, res, next) => {
//     const authHeader = req.headers['authorization'];
//     const token = authHeader && authHeader.split(' ')[1];
    
//     if (!token) return res.status(401).json({ error: "Access denied" });

//     jwt.verify(token, process.env.JWT_SECRET || 'supersecret', (err, user) => {
//         if (err) return res.status(403).json({ error: "Invalid token" });
//         req.user = user;
//         next();
//     });
// };

// // 1. TEST ROUTE (Public - Check this in browser)
// app.get("/", (req, res) => {
//     res.send("Keeper App Backend is live and connected!");
// });

// // --- AUTH ROUTES ---

// app.post('/register', async (req, res) => {
//     try {
//         const { email, password } = req.body;
//         const hashedPassword = await bcrypt.hash(password, 10);
//         const newUser = await pool.query(
//             "INSERT INTO users (email, password) VALUES ($1, $2) RETURNING id, email",
//             [email, hashedPassword]
//         );
//         res.status(201).json(newUser.rows[0]);
//     } catch (err) {
//         res.status(500).json({ error: "User registration failed" });
//     }
// });

// app.post('/login', async (req, res) => {
//     try {
//         const { email, password } = req.body;
//         const user = await pool.query("SELECT * FROM users WHERE email = $1", [email]);
        
//         if (user.rows.length === 0) return res.status(400).json({ error: "User not found" });

//         const validPassword = await bcrypt.compare(password, user.rows[0].password);
//         if (!validPassword) return res.status(400).json({ error: "Invalid password" });

//         const token = jwt.sign({ userId: user.rows[0].id }, process.env.JWT_SECRET || 'supersecret');
//         res.json({ token });
//     } catch (err) {
//         res.status(500).json({ error: "Login error" });
//     }
// });

// // --- NOTES ROUTES (Protected) ---

// app.get('/notes', authenticateToken, async (req, res) => {
//     try {
//         const notes = await pool.query("SELECT * FROM notes WHERE user_id = $1", [req.user.userId]);
//         res.json(notes.rows);
//     } catch (err) {
//         res.status(500).json({ error: "Could not fetch notes" });
//     }
// });

// app.post('/notes', authenticateToken, async (req, res) => {
//     try {
//         const { title, content } = req.body;
//         const newNote = await pool.query(
//             "INSERT INTO notes (user_id, title, content) VALUES ($1, $2, $3) RETURNING *",
//             [req.user.userId, title, content]
//         );
//         res.json(newNote.rows[0]);
//     } catch (err) {
//         res.status(500).json({ error: "Failed to add note" });
//     }
// });

// app.delete('/notes/:id', authenticateToken, async (req, res) => {
//     try {
//         await pool.query("DELETE FROM notes WHERE id = $1 AND user_id = $2", [req.params.id, req.user.userId]);
//         res.json({ message: "Note deleted" });
//     } catch (err) {
//         res.status(500).json({ error: "Failed to delete note" });
//     }
// });

// const PORT = process.env.PORT || 5000;
// app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

// export default app;

import 'dotenv/config';
import express from 'express';
import pkg from 'pg';
const { Pool } = pkg;
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import cors from 'cors';

const app = express();

// --- CORS CONFIGURATION ---
const allowedOrigins = [
    'http://localhost:5173', // Keep local Vite for development
    process.env.FRONTEND_URL // Pulls from Vercel/Neon environment
];

app.use(cors({
    origin: function (origin, callback) {
        if (!origin) return callback(null, true);
        
        if (allowedOrigins.includes(origin)) {
            return callback(null, true);
        } else {
            return callback(new Error('Not allowed by CORS'), false);
        }
    },
    credentials: true
}));

app.use(express.json());

// Database Connection for Neon
const pool = new Pool({
  connectionString: process.env.POSTGRES_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

// Middleware: Authenticate JWT
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) return res.status(401).json({ error: "Access denied" });

    // 🛡️ SECURITY FIX: Removed 'supersecret' fallback so it fails safely if env is missing
    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ error: "Invalid token" });
        req.user = user;
        next();
    });
};

// 1. TEST ROUTE
app.get("/", (req, res) => {
    res.send("Keeper App Backend is live and connected!");
});

// --- AUTH ROUTES ---

app.post('/register', async (req, res) => {
    try {
        const { email, password } = req.body;

        // 🛡️ INPUT VALIDATION: Stop empty registrations
        if (!email || !password || email.trim() === "" || password.trim() === "") {
            return res.status(400).json({ error: "Email and password are required fields." });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = await pool.query(
            "INSERT INTO users (email, password) VALUES ($1, $2) RETURNING id, email",
            [email.trim(), hashedPassword]
        );
        res.status(201).json(newUser.rows[0]);
    } catch (err) {
        // Handle duplicate key errors uniquely if email is unique
        if (err.code === '23505') {
            return res.status(400).json({ error: "Email already exists" });
        }
        res.status(500).json({ error: "User registration failed" });
    }
});

app.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        // 🛡️ INPUT VALIDATION: Drop processing immediately if inputs are empty or spaces
        if (!email || !password || email.trim() === "" || password.trim() === "") {
            return res.status(400).json({ error: "Please provide both an email and password." });
        }

        const user = await pool.query("SELECT * FROM users WHERE email = $1", [email.trim()]);
        
        if (user.rows.length === 0) return res.status(400).json({ error: "User not found" });

        const validPassword = await bcrypt.compare(password, user.rows[0].password);
        if (!validPassword) return res.status(400).json({ error: "Invalid password" });

        // 🛡️ SECURITY FIX: Removed 'supersecret' fallback
        const token = jwt.sign({ userId: user.rows[0].id }, process.env.JWT_SECRET);
        res.json({ token });
    } catch (err) {
        res.status(500).json({ error: "Login error" });
    }
});

// --- NOTES ROUTES (Protected) ---

app.get('/notes', authenticateToken, async (req, res) => {
    try {
        const notes = await pool.query("SELECT * FROM notes WHERE user_id = $1", [req.user.userId]);
        res.json(notes.rows);
    } catch (err) {
        res.status(500).json({ error: "Could not fetch notes" });
    }
});

app.post('/notes', authenticateToken, async (req, res) => {
    try {
        const { title, content } = req.body;
        const newNote = await pool.query(
            "INSERT INTO notes (user_id, title, content) VALUES ($1, $2, $3) RETURNING *",
            [req.user.userId, title, content]
        );
        res.json(newNote.rows[0]);
    } catch (err) {
        res.status(500).json({ error: "Failed to add note" });
    }
});

app.delete('/notes/:id', authenticateToken, async (req, res) => {
    try {
        await pool.query("DELETE FROM notes WHERE id = $1 AND user_id = $2", [req.params.id, req.user.userId]);
        res.json({ message: "Note deleted" });
    } catch (err) {
        res.status(500).json({ error: "Failed to delete note" });
    }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

export default app;