# Hospital Appointment System

This is a comprehensive hospital appointment booking and management system, consisting of a Node.js backend API and a React Native frontend UI.

## Project Structure

- `medlab-api/`: Node.js, Express, MongoDB backend for user authentication, appointment management, and patient records.
- `medlab-ui/`: React Native mobile application for patients to book appointments and view their records.

## Setup Instructions

### Backend (medlab-api)
1. Navigate to the backend directory: `cd medlab-api`
2. Install dependencies: `npm install`
3. Configure your `.env` file based on `.env.example`.
4. Start the server: `npm run dev`

### Frontend (medlab-ui)
1. Navigate to the frontend directory: `cd medlab-ui`
2. Install dependencies: `npm install`
3. Start the application: `npm start` (or `npx react-native run-android` / `npx react-native run-ios`)

## Features
- User authentication (Patients & Admins)
- Doctor availability and time slot management
- Appointment booking, rescheduling, and cancellation
- Patient medical records and test results
