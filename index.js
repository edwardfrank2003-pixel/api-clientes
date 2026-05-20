const express = require('express'); // ¡Corregido aquí!
const mysql = require('mysql2');
require('dotenv').config();

const app = express();
app.use(express.json()); // Permite que la API entienda JSON desde Postman

// Configuración de la conexión a la Base de Datos utilizando tus variables de entorno
const db = mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
});

db.connect((err) => {
    if (err) {
        console.error('Error conectando a la base de datos:', err);
        return;
    }
    console.log('Conectado con éxito a la base de datos MySQL.');
});

// ==========================================
// OPERACIONES CRUD SOLICITADAS
// ==========================================

// 1. CREAR CLIENTE (POST) - Maneja el error 409 [cite: 98, 133, 138]
app.post('/clientes', (req, res) => {
    const { nombre, email, telefono } = req.body;
    
    // Consulta parametrizada utilizando "?" para prevenir inyección SQL (Seguridad) [cite: 102, 133]
    const query = 'INSERT INTO cliente (nombre, email, telefono) VALUES (?, ?, ?)';
    
    db.query(query, [nombre, email, telefono], (err, result) => {
        if (err) {
            if (err.code === 'ER_DUP_ENTRY') {
                return res.status(409).json({ 
                    error: 'Conflict', 
                    message: 'El correo electrónico ya se encuentra registrado.' 
                });
            }
            return res.status(500).json({ error: 'Internal Server Error', details: err.message });
        }
        res.status(201).json({ 
            message: 'Cliente creado con éxito', 
            id_cliente: result.insertId 
        });
    });
});

// 2. OBTENER TODOS LOS CLIENTES (GET)
app.get('/clientes', (req, res) => {
    const query = 'SELECT * FROM cliente';
    db.query(query, (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Internal Server Error', details: err.message });
        }
        res.status(200).json(results);
    });
});

// 3. ACTUALIZAR CLIENTE (PUT) - Maneja ID inexistente o email duplicado 
app.put('/clientes/:id', (req, res) => {
    const { id } = req.params;
    const { nombre, email, telefono } = req.body;
    const query = 'UPDATE cliente SET nombre = ?, email = ?, telefono = ? WHERE id_cliente = ?';
    
    db.query(query, [nombre, email, telefono, id], (err, result) => {
        if (err) {
            if (err.code === 'ER_DUP_ENTRY') {
                return res.status(409).json({ error: 'Conflict', message: 'El correo ya está en uso.' });
            }
            return res.status(500).json({ error: 'Internal Server Error', details: err.message });
        }
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Not Found', message: 'Cliente no encontrado.' });
        }
        res.status(200).json({ message: 'Cliente actualizado con éxito' });
    });
});

// 4. ELIMINAR CLIENTE (DELETE) - Maneja ID inexistente 
app.delete('/clientes/:id', (req, res) => {
    const { id } = req.params;
    const query = 'DELETE FROM cliente WHERE id_cliente = ?';
    
    db.query(query, [id], (err, result) => {
        if (err) {
            return res.status(500).json({ error: 'Internal Server Error', details: err.message });
        }
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Not Found', message: 'Cliente no encontrado.' });
        }
        res.status(200).json({ message: 'Cliente eliminado con éxito' });
    });
});

// Levantar el servidor
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Servidor corriendo en el puerto ${PORT}`);
});