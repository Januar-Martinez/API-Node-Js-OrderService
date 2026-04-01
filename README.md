# API Node.js — OrderService

API REST para gestionar clientes, productos y pedidos. Construida con **Node.js**, **Express** y **SQL Server Express**.

---

## 🛠️ Tecnologías

- Node.js
- Express
- SQL Server Express (Windows Authentication)
- mssql + msnodesqlv8
- dotenv / nodemon

---

### Crear la base de datos

Ejecuta el script `src/models/schema.sql` en SQL Server Management Studio.


## 🗄️ Modelo de datos

```
Customers        Products
─────────        ────────
id               id
name             name
email            price
                 stock

Orders           OrderDetails
──────           ────────────
id               id
customer_id ──►  order_id
total            product_id
created_at       quantity
                 subtotal
```