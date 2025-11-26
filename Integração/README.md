#CONFIGURAÇÕES DE AMBIENTE

PORT=3000
HOST=localhost
USER=root
PASSWORD=sua_senha_mysql
DATABASE=helpdesk

Chaves de Segurança
JWT_SECRET=sua_chave_secreta_aqui_para_jwt
GEMINI_API_KEY=SUA_CHAVE_GEMINI_API_AQUI

CRIAÇÃO DAS TABELAS NO MYSQL
CREATE TABLE Users (
    ID_User INT AUTO_INCREMENT PRIMARY KEY,
    User_Name VARCHAR(100) NOT NULL,
    User_Email VARCHAR(100) UNIQUE NOT NULL,
    User_Password VARCHAR(255) NOT NULL,
    User_Role ENUM('Cliente', 'Administrador') DEFAULT 'Cliente'
);

-- TABELA TICKETS
CREATE TABLE tickets (
    id_ticket INT AUTO_INCREMENT PRIMARY KEY,
    ticket_title VARCHAR(255) NOT NULL,
    ticket_description TEXT,
    Ticket_category VARCHAR(50),      -- Coluna confirmada como Ticket_category
    ticket_priority ENUM('Baixa', 'Media', 'Alta'), -- Note: 'Media' sem acento
    ID_User_Requesting INT,           -- Coluna confirmada como ID_User_Requesting (Foreign Key)
    Ticket_Status VARCHAR(20) DEFAULT 'Aberto', -- Coluna confirmada como Ticket_Status
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (ID_User_Requesting) REFERENCES Users(ID_User)
);
