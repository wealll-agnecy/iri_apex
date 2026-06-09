# IRI APEX Project

## Repository Structure
- `frontend/`: React frontend application
- `backend/`: Node.js/Express backend API
- `documentation/`: Project documentation

## Setup Instructions

### Environment Setup
1. Copy `.env.example` to `.env` in both the `frontend` and `backend` directories.
2. Fill in the required environment variables in the `.env` files. **Never commit the `.env` files.**

### Backend Setup
1. Navigate to the `backend` directory: `cd backend`
2. Install dependencies: `npm install`
3. Start the server: `npm start` (or `npm run dev` for development)

### Frontend Setup
1. Navigate to the `frontend` directory: `cd frontend`
2. Install dependencies: `npm install`
3. Start the development server: `npm run dev`

## Build Commands
- Frontend Production Build: `cd frontend && npm run build`
- Backend runs directly via Node.js.

## Deployment Process
1. Push completed features to the `staging` branch.
2. Create a Pull Request from `staging` to `main`.
3. After review and QA approval, merge into `main` for production deployment.
4. No feature shall be deployed directly from a developer machine.

## Important Dependencies
- **Frontend**: React, Vite, React Router, React Bootstrap, Framer Motion
- **Backend**: Express, Mongoose, JsonWebToken, Razorpay, BullMQ, Firebase Admin
