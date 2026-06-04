# DPDP Act Compliance & Personal Data Intelligence Platform

An AI-powered compliance platform built for India's Digital Personal Data Protection Act, 2023.

## Features

- Indian PII Scanner
- Aadhaar, PAN, UPI, Voter ID, Passport, Driving Licence Detection
- Mobile Number and Email Detection
- Microsoft Presidio Integration
- Groq LLM Contextual PII Detection
- spaCy NER Detection
- DPDP Data Classification
- Consent Management
- Data Principal Rights Request Portal
- Breach Incident Manager
- 72-Hour Breach Reporting Tracker
- Compliance Score Dashboard
- Immutable Audit Logs
- WeasyPrint PDF Reports
- Celery + Redis Async Scanning
- PostgreSQL Database
- Role-Based Access Control

## Tech Stack

### Backend
- FastAPI
- PostgreSQL
- SQLAlchemy
- Microsoft Presidio
- Groq API
- spaCy
- Celery
- Redis
- WeasyPrint

### Frontend
- React.js
- Vite
- Recharts
- jsPDF
- CSS

### DevOps
- Docker
- Redis
- Prometheus
- Grafana
- GitHub Actions

## User Roles

- DPO
- IT Admin
- Legal
- Data Principal

## Core Modules

### 1. PII Scanner

Detects Indian personal identifiers:

- Aadhaar
- PAN
- UPI ID
- Voter ID
- Passport
- Driving Licence
- Mobile Number
- Email

### 2. Consent Management

Tracks:

- Data Principal name
- Purpose
- Consent status
- Expiry date
- Withdrawal

### 3. Rights Request Portal

Supports:

- Right to Access
- Right to Correction
- Right to Erasure

### 4. Breach Management

Tracks:

- Breach title
- Description
- Severity
- Status
- 72-hour reporting deadline

### 5. Audit Trail

Every important action is logged:

- Scan
- Consent creation
- Consent withdrawal
- Rights request
- Breach creation

Audit logs are immutable using PostgreSQL triggers.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | /scan | Scan text for PII |
| POST | /upload | Upload TXT/PDF and scan |
| GET | /history | View scan history |
| DELETE | /history/{id} | Delete scan history |
| POST | /consent | Create consent |
| GET | /consent | View consents |
| PUT | /consent/{id}/withdraw | Withdraw consent |
| POST | /rights | Create rights request |
| GET | /rights | View rights requests |
| POST | /breach | Create breach |
| GET | /breach | View breach logs |
| GET | /analytics | View compliance analytics |
| GET | /audit | View audit logs |
| GET | /report | Generate PDF report |
| POST | /scan-async | Submit async scan job |

## Setup Instructions

### Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload