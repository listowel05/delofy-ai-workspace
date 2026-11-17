#!/bin/bash

# 1. Boot the Kiro Gateway silently in the background (&)
cd kiro_proxy/kiro-gateway
python main.py --port 8001 &
cd ../..

# 2. Boot the Model Gateway silently in the background (&)
cd model_gateway
python omniroute.py &
cd ..

# 3. Boot the main FastAPI Backend in the foreground on Render's assigned port
cd backend && uvicorn main:app --host 0.0.0.0 --port $PORT