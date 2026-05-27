# MFGCORP IPAM (IP Address Management)

A lightweight, serverless-ready IP Address Management (IPAM) and network documentation tool built for modern network engineering workflows. 

## Features
* **Subnet Allocation:** Define network CIDR blocks with VLAN tagging.
* **IP Address Tracking:** Assign, track, and release individual IP addresses to specific hostnames and MAC addresses.
* **Network Trunks:** Document switchport trunk configurations and allowed VLAN routing.
* **DHCP Scopes:** Establish dynamic IP pools while safely reserving default gateway addresses.

## Tech Stack
* **Frontend:** React (Vite) + Lucide Icons
* **Backend:** Python 3 + Flask (Local Bridge) / AWS Lambda (Production)
* **Database:** DynamoDB (In-Memory for local dev)

## Local Development Setup

To run this project locally, you will need two terminal windows to run the frontend and backend simultaneously.

### 1. Start the Backend API
The backend utilizes a Python Flask bridge that simulates an AWS API Gateway and runs an In-Memory SQLite version of DynamoDB.

```bash
# Navigate to the project directory
cd mfgcorp.ipam

# Activate your virtual environment
source .venv/bin/activate

# Install dependencies (if first time)
pip install flask flask-cors boto3

# Start the local API server
cd backend
python3 local_api.py

The API will run on http://127.0.0.1:5000

# Navigate to the frontend directory
cd mfgcorp.ipam/frontend

# Install dependencies (if first time)
npm install

# Start the Vite development server
npm run dev

The UI will be available at http://localhost:5173
