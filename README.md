// READ ME AND GUIDE TO CAMPUS CONNECT //
// MEMBERS: BRANDON, AKSHAT, JUSTIN, RAY, CHI //

CampusConnect

A full-stack web platform designed to help Wayne State students connect with campus resources, communities, and each other.

CampusConnect is a modern student engagement platform built with a React frontend, a Node.js/Express backend, and a MySQL database deployed through Docker Compose.
The project demonstrates full-stack development, API design, database modeling, responsive UI, authentication, and DevOps workflow.

 Features 
Student-Facing Features
Campus resources directory
Student community feed (posts & updates)
User profiles
Authentication (login, registration)
Modern responsive UI using React + Material UI

 Technical Features
Full REST API (Express.js)
Secure environment variables with .env
MySQL database via Docker Compose
Layered architecture (routes → controllers → models)
Git branching strategy (main, dev, backend-setup, UI-setup)

 Tech Stack
Frontend, React, Material UI, React Router
Backend, Node.js, Express.js, dotenv, MySQL2
Database & DevOps
MySQL (Docker container)
Docker Compose
VS Code Git integration

 Running the Project Locally
1. Clone the Repository
git clone https://github.com/<your-username>/CampusConnect.git
cd CampusConnect

2. Start the Backend
a. Navigate to backend
cd backend
b. Start Docker containers
docker-compose up -d


This launches:

MySQL database
(Optional) phpMyAdmin
c. Install backend dependencies
npm install
d. Run server
npm start

3. Start the Frontend

Open a second terminal:
cd frontend
npm install
npm start


This launches React on http://localhost:3000/.

 Environment Variables

Create a .env file inside /backend:

DB_HOST=db
DB_USER=root
DB_PASSWORD=yourpassword
DB_NAME=campusconnect
PORT=5000


(Your .env is automatically ignored by Git.)
