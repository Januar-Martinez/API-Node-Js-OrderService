IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = 'OrderServiceDB')
BEGIN
    CREATE DATABASE OrderServiceDB;
END
GO

USE OrderServiceDB;
GO

IF NOT EXISTS (SELECT * FROM sysobjects WHERE name = 'Customers' AND xtype = 'U')
BEGIN
    CREATE TABLE Customers (
        id    INT IDENTITY(1,1) PRIMARY KEY,
        name  NVARCHAR(100) NOT NULL,
        email NVARCHAR(150) NOT NULL UNIQUE
    );
END
GO

IF NOT EXISTS (SELECT * FROM sysobjects WHERE name = 'Products' AND xtype = 'U')
BEGIN
    CREATE TABLE Products (
        id    INT IDENTITY(1,1) PRIMARY KEY,
        name  NVARCHAR(100) NOT NULL,
        price DECIMAL(10, 2) NOT NULL,
        stock INT NOT NULL DEFAULT 0
    );
END
GO

IF NOT EXISTS (SELECT * FROM sysobjects WHERE name = 'Orders' AND xtype = 'U')
BEGIN
    CREATE TABLE Orders (
        id          INT IDENTITY(1,1) PRIMARY KEY,
        customer_id INT NOT NULL,
        total       DECIMAL(10, 2) NOT NULL DEFAULT 0,
        created_at  DATETIME NOT NULL DEFAULT GETDATE(),

        CONSTRAINT FK_Orders_Customer FOREIGN KEY (customer_id)
            REFERENCES Customers(id)
    );
END
GO

IF NOT EXISTS (SELECT * FROM sysobjects WHERE name = 'OrderDetails' AND xtype = 'U')
BEGIN
    CREATE TABLE OrderDetails (
        id         INT IDENTITY(1,1) PRIMARY KEY,
        order_id   INT NOT NULL,
        product_id INT NOT NULL,
        quantity   INT NOT NULL,
        subtotal   DECIMAL(10, 2) NOT NULL,

        CONSTRAINT FK_OrderDetails_Order FOREIGN KEY (order_id)
            REFERENCES Orders(id),

        CONSTRAINT FK_OrderDetails_Product FOREIGN KEY (product_id)
            REFERENCES Products(id)
    );
END
GO

INSERT INTO Customers (name, email) VALUES
('Carlos Gómez',   'carlos@email.com'),
('Laura Martínez', 'laura@email.com');

INSERT INTO Products (name, price, stock) VALUES
('Camiseta',  25000, 50),
('Pantalón',  60000, 30),
('Zapatos',  120000, 20);

GO