# 🛡️ Smart Complaint Portal

A web-based complaint management system that allows users to register, submit, track, and manage complaints through a simple and user-friendly interface.

## 📌 Project Overview

Smart Complaint Portal is a full-stack web application developed to simplify the complaint registration and tracking process.

Users can create an account, log in securely, submit complaints, and track the status of their complaints. The system provides a structured platform for managing complaints efficiently.

## 🎯 Objectives

- Provide an easy platform for submitting complaints
- Allow users to track complaint status
- Provide secure user authentication
- Organize complaints by categories
- Provide search, filter, and sorting functionality
- Provide a responsive and user-friendly interface
- Reduce manual complaint management

## ✨ Features

### 👤 User Features

- User Registration
- User Login
- JWT-based Authentication
- Submit Complaints
- View Submitted Complaints
- Complaint Details
- Complaint Status Tracking
- Search Complaints
- Filter by Status
- Filter by Category
- Sort Complaints
- Refresh Complaint List
- Logout

### 🛡️ Admin Features

- Admin Role Support
- View All Complaints
- Update Complaint Status
- Delete Complaints
- Complaint Management Dashboard

> Admin account creation and testing can be configured separately.

## 📊 Complaint Status

The system supports the following complaint statuses:

- 🟡 PENDING
- 🔵 IN_PROGRESS
- 🟢 RESOLVED

## 🛠️ Technology Stack

### Frontend

- React.js
- JavaScript
- Axios
- HTML5
- CSS / Inline Styling

### Backend

- Java
- Spring Boot
- Spring Security
- JWT Authentication
- REST APIs
- Maven

### Database

- MySQL
- Spring Data JPA
- Hibernate

### Development Tools

- Visual Studio Code
- Spring Tool Suite (STS)
- MySQL Workbench
- Postman
- Git & GitHub

## 🏗️ Project Architecture

```text
Smart Complaint Portal
│
├── Frontend
│   ├── React.js
│   ├── Axios
│   └── App.jsx
│
├── Backend
│   ├── Spring Boot
│   ├── REST Controllers
│   ├── Services
│   ├── Repositories
│   ├── Entities
│   ├── DTOs
│   ├── JWT Authentication
│   └── Exception Handling
│
└── Database
    └── MySQL