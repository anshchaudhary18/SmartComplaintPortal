# Smart Complaint Portal

A backend REST API application built using Spring Boot for managing and tracking user complaints.

## 📌 Project Overview

Smart Complaint Portal is a RESTful backend application that allows users to create, view, update, and delete complaints.

The application follows a layered architecture and uses DTOs, validation, exception handling, Lombok, MySQL, and Swagger/OpenAPI documentation.

## 🚀 Features

- Create a new complaint
- Get all complaints
- Get complaint by ID
- Update complaint status
- Delete a complaint
- Request validation
- Global exception handling
- 404 handling for non-existing complaints
- MySQL database integration
- DTO-based request and response handling
- Lombok integration
- Swagger/OpenAPI documentation
- RESTful API architecture

## 🛠️ Technologies Used

- Java 17
- Spring Boot
- Spring Web
- Spring Data JPA
- Hibernate
- MySQL
- Maven
- Lombok
- Swagger / OpenAPI
- Jakarta Validation

## 🏗️ Project Architecture

The application follows a layered architecture:

```text
Controller
    ↓
DTO
    ↓
Service
    ↓
Repository
    ↓
MySQL Database