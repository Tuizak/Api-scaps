const express = require('express');
const mysql = require('mysql2');
const multer = require('multer');
const path = require('path');
const cors = require('cors');

const app = express();
const port = 5000;

// Middleware
app.use(cors());
app.use(express.json());

// MySQL Connection
const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'Scaps',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Test connection
pool.getConnection((err, connection) => {
    if (err) throw err;
    console.log('Database connected successfully');
    connection.release();
});

// Multer config for image uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        cb(null, `${Date.now()}_${file.originalname}`);
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
    fileFilter: (req, file, cb) => {
        const filetypes = /jpeg|jpg|png|webp|jfif/;
        const mimetype = filetypes.test(file.mimetype);
        const extname = filetypes.test(path.extname(file.originalname).toLowerCase());

        if (mimetype && extname) {
            return cb(null, true);
        }
        cb(new Error('Solo se permiten imágenes (jpeg, jpg, png, webp)'));
    }
});

// Serve static files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.get('/api/gorras', (req, res) => {
    pool.query('SELECT * FROM gorras', (error, results) => {
        if (error) {
            console.error('Error fetching gorras:', error);
            return res.status(500).json({ error: error.message });
        }
        res.json(results);
    });
});

app.post('/api/gorras', upload.single('imagen'), (req, res) => {
    const { Nombre, precio, descripcion } = req.body;
    const imagen = req.file ? `/uploads/${req.file.filename}` : null;

    pool.query(
        'INSERT INTO gorras (Nombre, precio, imagen, descripcion) VALUES (?, ?, ?, ?)',
        [Nombre, precio, imagen, descripcion],
        (error, results) => {
            if (error) {
                console.error('Error creating gorra:', error);
                return res.status(500).json({ error: error.message });
            }
            res.status(201).json({
                id: results.insertId,
                Nombre,
                precio,
                imagen,
                descripcion
            });
        }
    );
});

app.put('/api/gorras/:id', upload.single('imagen'), (req, res) => {
    const { id } = req.params;
    const { Nombre, precio, descripcion } = req.body;
    const imagen = req.file ? `/uploads/${req.file.filename}` : null;

    const updates = [];
    const values = [];

    if (Nombre) {
        updates.push('Nombre = ?');
        values.push(Nombre);
    }
    if (precio) {
        updates.push('precio = ?');
        values.push(precio);
    }
    if (imagen) {
        updates.push('imagen = ?');
        values.push(imagen);
    }
    if (descripcion) {
        updates.push('descripcion = ?');
        values.push(descripcion);
    }

    if (updates.length === 0) {
        return res.status(400).json({ error: 'No data to update' });
    }

    values.push(id);
    const query = `UPDATE gorras SET ${updates.join(', ')} WHERE id = ?`;

    pool.query(query, values, (error, results) => {
        if (error) {
            console.error('Error updating gorra:', error);
            return res.status(500).json({ error: error.message });
        }
        res.json({ message: 'Gorra actualizada correctamente' });
    });
});

app.delete('/api/gorras/:id', (req, res) => {
    const { id } = req.params;
    pool.query('DELETE FROM gorras WHERE id = ?', [id], (error, results) => {
        if (error) {
            console.error('Error deleting gorra:', error);
            return res.status(500).json({ error: error.message });
        }
        res.json({ message: 'Gorra eliminada correctamente' });
    });
});

app.post('/api/login', (req, res) => {
    const { Usuario, password } = req.body;
    pool.query(
        'SELECT * FROM admin WHERE Usuario = ? AND password = ?',
        [Usuario, password],
        (error, results) => {
            if (error) {
                console.error('Error during login:', error);
                return res.status(500).json({ error: error.message });
            }
            if (results.length > 0) {
                res.json({ message: 'Login exitoso' });
            } else {
                res.status(401).json({ message: 'Credenciales incorrectas' });
            }
        }
    );
});

app.delete('/api/gorras/:id', (req, res) => {
    const { id } = req.params;
    pool.query('DELETE FROM gorras WHERE id = ?', [id], (error, results) => {
        if (error) {
            console.error('Error deleting gorra:', error);
            return res.status(500).json({ error: error.message });
        }
        res.json({ message: 'Gorra eliminada correctamente' });
    });
});

app.put('/api/gorras/:id', upload.single('imagen'), (req, res) => {
    const { id } = req.params;
    const { Nombre, precio, descripcion } = req.body;
    const imagen = req.file ? `/uploads/${req.file.filename}` : null;

    const updates = [];
    const values = [];

    if (Nombre) {
        updates.push('Nombre = ?');
        values.push(Nombre);
    }
    if (precio) {
        updates.push('precio = ?');
        values.push(precio);
    }
    if (imagen) {
        updates.push('imagen = ?');
        values.push(imagen);
    }
    if (descripcion) {
        updates.push('descripcion = ?');
        values.push(descripcion);
    }

    if (updates.length === 0) {
        return res.status(400).json({ error: 'No se proporcionaron datos para actualizar' });
    }

    values.push(id);
    const query = `UPDATE gorras SET ${updates.join(', ')} WHERE id = ?`;

    pool.query(query, values, (error, results) => {
        if (error) {
            console.error('Error al actualizar gorra:', error);
            return res.status(500).json({ error: error.message });
        }
        res.json({ 
            message: 'Gorra actualizada correctamente',
            id: id,
            updates: req.body
        });
    });
});


app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});