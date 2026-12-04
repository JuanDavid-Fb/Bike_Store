-- ============================================================
-- BIKESTORE · Esquema de base de datos (MySQL 8 / MariaDB 10.5+)
-- Ejecutar primero este script y luego seed.sql
-- ============================================================
SET NAMES utf8mb4;
CREATE DATABASE IF NOT EXISTS bikestore CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE bikestore;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS cita, pago, detalle_pedido, pedido, carrito, producto, categoria, enlace_recuperacion, usuario;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE usuario (
  id_usuario  INT AUTO_INCREMENT PRIMARY KEY,
  nombre      VARCHAR(80)  NOT NULL,
  correo      VARCHAR(120) NOT NULL UNIQUE,
  contrasena  VARCHAR(120) NOT NULL COMMENT 'hash bcrypt, nunca texto plano',
  rol         VARCHAR(15)  NOT NULL DEFAULT 'cliente',
  activo      BOOLEAN      NOT NULL DEFAULT TRUE,
  creado_en   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT ck_usuario_rol CHECK (rol IN ('cliente','administrador'))
) ENGINE=InnoDB;

CREATE TABLE enlace_recuperacion (
  id_enlace        INT AUTO_INCREMENT PRIMARY KEY,
  id_usuario       INT NOT NULL,
  token_hash       CHAR(64) NOT NULL COMMENT 'SHA-256 del token enviado por correo',
  usado            BOOLEAN NOT NULL DEFAULT FALSE,
  fecha_expiracion DATETIME NOT NULL,
  UNIQUE KEY uq_enlace_token (token_hash),
  CONSTRAINT fk_enlace_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE categoria (
  id_categoria INT AUTO_INCREMENT PRIMARY KEY,
  nombre       VARCHAR(40) NOT NULL UNIQUE,
  tipo         VARCHAR(12) NOT NULL DEFAULT 'bicicleta' COMMENT 'bicicleta o accesorio',
  CONSTRAINT ck_categoria_tipo CHECK (tipo IN ('bicicleta','accesorio'))
) ENGINE=InnoDB;

CREATE TABLE producto (
  id_producto  INT AUTO_INCREMENT PRIMARY KEY,
  id_categoria INT NOT NULL,
  nombre       VARCHAR(80) NOT NULL UNIQUE,
  marca        VARCHAR(40) NULL,
  uso          VARCHAR(160) NULL COMMENT 'frase corta de uso',
  descripcion  TEXT NOT NULL,
  precio       DECIMAL(12,0) NOT NULL,
  precio_anterior DECIMAL(12,0) NULL COMMENT 'precio antes del descuento',
  tallas       VARCHAR(120) NULL COMMENT 'tallas separadas por coma',
  detalle      LONGTEXT NULL COMMENT 'JSON: destacados, componentes, aptitud, garantía',
  existencias  INT NOT NULL DEFAULT 0,
  imagen       TEXT,
  activo       BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT ck_producto_precio CHECK (precio > 0),
  CONSTRAINT ck_producto_existencias CHECK (existencias >= 0),
  CONSTRAINT fk_producto_categoria FOREIGN KEY (id_categoria) REFERENCES categoria(id_categoria)
) ENGINE=InnoDB;

-- Carrito guardado por cliente (RF-08): se recupera al volver a iniciar sesión
CREATE TABLE carrito (
  id_usuario  INT NOT NULL,
  id_producto INT NOT NULL,
  cantidad    INT NOT NULL,
  PRIMARY KEY (id_usuario, id_producto),
  CONSTRAINT ck_carrito_cantidad CHECK (cantidad > 0),
  CONSTRAINT fk_carrito_usuario  FOREIGN KEY (id_usuario)  REFERENCES usuario(id_usuario) ON DELETE CASCADE,
  CONSTRAINT fk_carrito_producto FOREIGN KEY (id_producto) REFERENCES producto(id_producto)
) ENGINE=InnoDB;

CREATE TABLE pedido (
  id_pedido       INT AUTO_INCREMENT PRIMARY KEY,
  id_usuario      INT NOT NULL,
  numero_pedido   VARCHAR(12) NOT NULL UNIQUE,
  fecha_pedido    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  total           DECIMAL(12,0) NOT NULL,
  direccion_envio VARCHAR(200) NOT NULL,
  CONSTRAINT fk_pedido_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario)
) ENGINE=InnoDB;

-- Tabla asociativa pedido–producto (N:M). Conserva nombre y precio de la compra (HU-11)
CREATE TABLE detalle_pedido (
  id_pedido       INT NOT NULL,
  id_producto     INT NOT NULL,
  nombre_producto VARCHAR(80) NOT NULL,
  cantidad        INT NOT NULL,
  precio_unitario DECIMAL(12,0) NOT NULL,
  PRIMARY KEY (id_pedido, id_producto),
  CONSTRAINT ck_detalle_cantidad CHECK (cantidad > 0),
  CONSTRAINT fk_detalle_pedido   FOREIGN KEY (id_pedido)   REFERENCES pedido(id_pedido) ON DELETE CASCADE,
  CONSTRAINT fk_detalle_producto FOREIGN KEY (id_producto) REFERENCES producto(id_producto)
) ENGINE=InnoDB;

CREATE TABLE pago (
  id_pago     INT AUTO_INCREMENT PRIMARY KEY,
  id_pedido   INT NOT NULL UNIQUE,
  referencia  VARCHAR(60) NOT NULL,
  estado_pago VARCHAR(30) NOT NULL,
  metodo_pago VARCHAR(30) NOT NULL,
  fecha_pago  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_pago_pedido FOREIGN KEY (id_pedido) REFERENCES pedido(id_pedido) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE INDEX idx_producto_categoria ON producto(id_categoria);
CREATE INDEX idx_producto_activo    ON producto(activo);
CREATE INDEX idx_pedido_fecha       ON pedido(fecha_pedido);

-- Citas del taller (mantenimiento y alistamiento de bicicletas)
CREATE TABLE cita (
  id_cita     INT AUTO_INCREMENT PRIMARY KEY,
  id_usuario  INT NOT NULL,
  codigo      VARCHAR(12) NOT NULL UNIQUE,
  servicio    VARCHAR(60) NOT NULL,
  fecha       DATE NOT NULL,
  hora        CHAR(5) NOT NULL,
  bicicleta   VARCHAR(80) NOT NULL,
  notas       VARCHAR(300) NULL,
  estado      VARCHAR(15) NOT NULL DEFAULT 'Confirmada',
  creado_en   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_cita_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario),
  INDEX idx_cita_fecha_hora (fecha, hora)
) ENGINE=InnoDB;
