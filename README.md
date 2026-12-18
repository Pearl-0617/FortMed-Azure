# FortMed Azure
### Resort Reservation and Guest Management System

FortMed Azure is a web-based resort reservation and guest management system developed for **Cebu Club Fort Med Resort**. It helps streamline reservation management, guest inquiries, room availability, payment monitoring, and administrative operations through a centralized platform.

## Project Overview

The system provides an organized and user-friendly platform for managing resort operations. It includes a guest-facing reservation portal and an administrative dashboard for resort staff.

## Features

### Guest Portal
- Browse available rooms and resort accommodations.
- View room details, images, and amenities.
- Submit reservation requests.
- Send inquiries to resort staff.
- View reservation-related information.

### Admin and Staff Dashboard
- Dashboard overview of resort operations.
- Reservation management.
- Room and room availability management.
- Guest inquiry management.
- Payment monitoring.
- Reservation cancellations and rebooking.
- Response template management.
- Staff account management.
- Reports and analytics.
- Activity logs.

## Technologies Used

| Component | Technology |
|---|---|
| Frontend | React.js |
| Build Tool | Vite |
| Backend | Java, Spring Boot |
| Database | MySQL |
| Backend Build Tool | Maven |
| API Communication | REST API |

## Project Structure

```text
FortMed-Azure/
├── backend/
│   ├── src/
│   └── pom.xml
├── database/
│   └── schema.sql
├── frontend/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── vite.config.js
├── IMPROVEMENTS.md
└── README.md
```

## Requirements

Before running the project, make sure you have installed:

- Node.js and npm
- Java JDK 17 or later
- Maven
- MySQL Server
- IntelliJ IDEA or another Java IDE
- Visual Studio Code or another code editor

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/Pearl-0617/FortMed-Azure.git
cd FortMed-Azure
```

### 2. Set Up the Database

1. Open MySQL Workbench.
2. Open `database/schema.sql`.
3. Execute the SQL script to create the database and tables.
4. Make sure your MySQL server is running.

### 3. Configure the Backend

Open the backend folder:

```bash
cd backend
```

Configure your database environment variables:

```text
DB_URL=jdbc:mysql://localhost:3306/fortmed_azure?serverTimezone=Asia/Manila
DB_USER=root
DB_PASSWORD=your_mysql_password
```

Run the Spring Boot application using IntelliJ IDEA or Maven.

### 4. Configure the Frontend

Open a separate terminal:

```bash
cd frontend
npm install
```

Create a `.env` file based on `.env.example` and configure:

```env
VITE_API_URL=http://localhost:8080
```

Start the development server:

```bash
npm run dev
```

Open the local URL displayed by Vite, usually:

`http://localhost:5173`

## Environment Configuration

Do not upload actual passwords, API keys, or private environment files to GitHub.

Use `.env.example` as a reference when configuring your local environment.

## Deployment

The frontend is deployed on Vercel:

https://clubfortmed.vercel.app

The backend and database require their own configured hosting environments.

## Project Information

**Project Name:** FortMed Azure  
**Project Type:** Web-Based Resort Reservation and Guest Management System  
**Frontend:** React.js  
**Backend:** Spring Boot  
**Database:** MySQL  
**Developer:** Merry Pearl Villegas

---

*FortMed Azure — Making resort reservation and guest management more organized and efficient.*
