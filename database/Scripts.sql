CREATE DATABASE IF NOT EXISTS locadora_videogames;
USE locadora_videogames;

CREATE TABLE endereco (
    id_endereco INT AUTO_INCREMENT PRIMARY KEY,
    rua VARCHAR(150) NOT NULL,
    numero VARCHAR(10) NOT NULL,
    bairro VARCHAR(100) NOT NULL,
    cidade VARCHAR(100) NOT NULL,
    estado VARCHAR(2) NOT NULL
);

CREATE TABLE filial (
    id_filial INT AUTO_INCREMENT PRIMARY KEY,
    id_endereco INT NOT NULL,
    nome VARCHAR(100) NOT NULL,
    telefone VARCHAR(15) NOT NULL,
    CONSTRAINT fk_filial_endereco FOREIGN KEY (id_endereco) REFERENCES endereco(id_endereco)
);

CREATE TABLE cliente (
    id_cliente INT AUTO_INCREMENT PRIMARY KEY,
    id_endereco INT NOT NULL,
    nome VARCHAR(100) NOT NULL,
    cpf VARCHAR(14) NOT NULL UNIQUE,
    telefone VARCHAR(15),
    email VARCHAR(100) UNIQUE,
    CONSTRAINT fk_cliente_endereco FOREIGN KEY (id_endereco) REFERENCES endereco(id_endereco)
);

CREATE TABLE console (
    id_console INT AUTO_INCREMENT PRIMARY KEY,
    id_filial INT NOT NULL,
    modelo VARCHAR(50) NOT NULL,
    numero_serie VARCHAR(50) NOT NULL UNIQUE,
    valor_diaria DECIMAL(8, 2) NOT NULL CHECK (valor_diaria > 0),
    status VARCHAR(20) DEFAULT 'Disponivel' CHECK (status IN ('Disponivel', 'Alugado', 'Manutencao')),
    CONSTRAINT fk_console_filial FOREIGN KEY (id_filial) REFERENCES filial(id_filial)
);

CREATE TABLE locacao (
    id_locacao INT AUTO_INCREMENT PRIMARY KEY,
    id_cliente INT NOT NULL,
    id_filial INT NOT NULL,
    data_locacao DATETIME DEFAULT CURRENT_TIMESTAMP,
    data_devolucao_prevista DATE NOT NULL,
    valor_total DECIMAL(10, 2) DEFAULT 0.00,
    dias INT NOT NULL CHECK (dias > 0),
    CONSTRAINT fk_locacao_cliente FOREIGN KEY (id_cliente) REFERENCES cliente(id_cliente),
    CONSTRAINT fk_locacao_filial FOREIGN KEY (id_filial) REFERENCES filial(id_filial)
);

CREATE TABLE item_locacao (
    id_item INT AUTO_INCREMENT PRIMARY KEY,
    id_locacao INT NOT NULL,
    id_console INT NOT NULL,
    preco_diaria_aplicado DECIMAL(8, 2) NOT NULL,
    CONSTRAINT fk_item_locacao FOREIGN KEY (id_locacao) REFERENCES locacao(id_locacao) ON DELETE CASCADE,
    CONSTRAINT fk_item_console FOREIGN KEY (id_console) REFERENCES console(id_console)
);



INSERT INTO endereco (rua, numero, bairro, cidade, estado) VALUES
('Av. Augusto Severo', '100', 'Centro', 'Mossoró', 'RN'),
('Av. das Américas', '500', 'Nova Betânia', 'Mossoró', 'RN'),
('Rua Dois de Maio', '10', 'Alto de São Manoel', 'Mossoró', 'RN');

INSERT INTO filial (id_endereco, nome, telefone) VALUES
(1, 'Filial Centro', '(84) 98888-0001'),
(2, 'Filial Shopping', '(84) 98888-0002');

INSERT INTO cliente (id_endereco, nome, cpf, telefone, email) VALUES
(3, 'Jonatas', '000.111.222-33', '(84) 99999-1111', 'jonatas@gmail.com'),
(3, 'Iasmyn', '444.555.666-77', '(84) 99999-2222', 'iasmyn@gmail.com'),
(3, 'Renata', '888.999.000-00', '(84) 99999-3333', 'renata@gmail.com');

INSERT INTO console (id_filial, modelo, numero_serie, valor_diaria, status) VALUES
(1, 'PlayStation 5', 'SN-PS5-001', 80.00, 'Alugado'),
(2, 'Nintendo Switch OLED', 'SN-NSW-003', 50.00, 'Alugado'),
(1, 'Xbox Series X', 'SN-XBOX-002', 75.00, 'Disponivel');

INSERT INTO locacao (id_cliente, id_filial, data_locacao, data_devolucao_prevista, valor_total, dias) VALUES
(1, 1, '2026-10-25 10:00:00', '2026-10-28', 240.00, 3),
(2, 2, '2026-10-26 14:30:00', '2026-10-27', 50.00, 1);

INSERT INTO item_locacao (id_locacao, id_console, preco_diaria_aplicado) VALUES
(1, 1, 80.00),
(2, 2, 50.00);



 



