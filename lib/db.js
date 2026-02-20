import mysql from "mysql2/promise";

const db = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: 'Fmu92762!',
    database: 'myDB',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
});

export { db };