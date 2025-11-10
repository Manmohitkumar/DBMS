// ...existing code...
// Node.js script to demonstrate CRUD operations using SQLite
const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('products.db');

// Create table
const createTable = `CREATE TABLE IF NOT EXISTS products (
    product_id INTEGER PRIMARY KEY,
    product_name TEXT NOT NULL,
    supplier_id INTEGER,
    unit_price REAL,
    quantity_in_stock INTEGER,
    reorder_level INTEGER
);`;
db.run(createTable, () => {
    // Insert a product
    const insertProduct = db.prepare(`INSERT INTO products (product_name, supplier_id, unit_price, quantity_in_stock, reorder_level) VALUES (?, ?, ?, ?, ?)`);
    insertProduct.run('Sample Product', 1, 10.99, 100, 20);
    insertProduct.finalize();

    // Read products
    console.log('All products:');
    db.each('SELECT * FROM products', (err, row) => {
        if (err) throw err;
        console.log(row);
    }, () => {
        // Update a product
        const updateProduct = `UPDATE products SET unit_price = 12.99 WHERE product_id = 1`;
        db.run(updateProduct, () => {
            // Delete a product
            const deleteProduct = `DELETE FROM products WHERE product_id = 1`;
            db.run(deleteProduct, () => {
                db.close();
            });
        });
    });
});
