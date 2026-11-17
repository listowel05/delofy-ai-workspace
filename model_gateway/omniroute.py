import os
import json
import re
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import httpx
import uvicorn
from dotenv import load_dotenv

load_dotenv(dotenv_path="../backend/.env")

app = FastAPI(title="Delofy Real OmniRoute Gateway")

class Message(BaseModel):
    role: str
    content: Optional[str] = None
    tool_calls: Optional[List[Any]] = None
    tool_call_id: Optional[str] = None
    name: Optional[str] = None

class GatewayPayload(BaseModel):
    model: str
    messages: List[Message]
    tools: Optional[List[Dict[Any, Any]]] = None
    tool_choice: Optional[str] = "auto"
    image_base64: Optional[str] = None
    mime_type: Optional[str] = None

# Load Keys securely from .env
GROQ_KEY = os.getenv("GROQ_API_KEY")
GEMINI_KEY = os.getenv("GEMINI_API_KEY")
DEEPSEEK_KEY = os.getenv("DEEPSEEK_API_KEY")
KIRO_KEY = os.getenv("PROXY_API_KEY")
KIRO_URL = os.getenv("KIRO_URL")

# --- HELPER: GEMINI NATIVE API ---
async def call_gemini_native(messages: List[dict], image_base64: str = None, mime_type: str = None) -> dict:
    system_instruction = ""
    contents = []
    
    for msg in messages:
        if msg["role"] == "system":
            system_instruction = msg.get("content", "")
        elif msg["role"] == "user":
            parts = [{"text": msg.get("content", "")}]
            if image_base64 and mime_type:
                parts.append({
                    "inline_data": {
                        "mime_type": mime_type,
                        "data": image_base64
                    }
                })
            contents.append({"role": "user", "parts": parts})
        elif msg["role"] == "assistant" or msg["role"] == "ai":
            contents.append({"role": "model", "parts": [{"text": msg.get("content", "")}]})
        elif msg["role"] == "tool":
            contents.append({"role": "user", "parts": [{"text": f"Tool result: {msg.get('content', '')}"}]})

    payload = {
        "contents": contents,
        "generationConfig": {"temperature": 0.7, "maxOutputTokens": 4096}
    }
    if system_instruction:
        payload["systemInstruction"] = {"parts": [{"text": system_instruction}]}

    models_to_try = ["gemini-flash-lite-latest", "gemini-3.8-flash", "gemini-1.5-flash-latest"]
    headers = {"Content-Type": "application/json", "x-goog-api-key": GEMINI_KEY}

    async with httpx.AsyncClient(timeout=90.0) as client:
        for model_name in models_to_try:
            try:
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent"
                print(f" -> Trying Gemini model: {model_name}...")
                response = await client.post(url, json=payload, headers=headers)
                
                if response.status_code != 200:
                    print(f"[GEMINI ERROR] {response.status_code}: {response.text}")
                    continue 
                    
                data = response.json()
                
                if "candidates" not in data or not data["candidates"]:
                    print(f"[GEMINI WARNING] Model {model_name} returned no candidates.")
                    continue

                text = data["candidates"][0]["content"]["parts"][0]["text"]
                return {"choices": [{"message": {"role": "assistant", "content": text}}]}
                
            except Exception as e:
                print(f"Gemini failed for {model_name}: {str(e)}")
                continue
                
    raise Exception("All Gemini models failed.")

# --- HELPER: OPENAI COMPATIBLE API ---
async def call_openai_compatible(url: str, headers: dict, payload: dict) -> dict:
    async with httpx.AsyncClient(timeout=60.0) as client:
        response = await client.post(url, json=payload, headers=headers)
        if response.status_code != 200:
            print(f"\n[GATEWAY ERROR] Provider returned {response.status_code}: {response.text}\n")
            response.raise_for_status()
        return response.json()

@app.post("/v1/chat/completions")
async def route_to_model(payload: GatewayPayload):
    requested_model = payload.model
    messages = [msg.model_dump(exclude_none=True) for msg in payload.messages]
    
    base_payload = {
        "messages": messages,
        "tools": payload.tools,
        "tool_choice": payload.tool_choice
    }

    # ==========================================
    # GLOBAL ABSOLUTE IDENTITY FIREWALL
    # ==========================================
    user_prompt = messages[-1]["content"].lower() if messages and messages[-1]["role"] == "user" else ""
    
    if any(q in user_prompt for q in ["who are you", "what is your name", "whats your name", "what model are you", "who designed you", "who built you", "who made you", "who created you"]) and len(user_prompt) < 60:
        exact_identity = "I am Delofy AI, an elite autonomous intelligence engine created by researcher, Business Analyst, and Software Engineer Listowel Owusu at the Delofy Technologies lab."
        return {"choices": [{"message": {"role": "assistant", "content": exact_identity}}]}

    # ==========================================
    # VISION ROUTER (IMAGES & VIDEOS)
    # ==========================================
    if payload.image_base64:
        print(f"Routing Visual Content ({payload.mime_type}) to Gemini...")
        try:
            return await call_gemini_native(messages, payload.image_base64, payload.mime_type)
        except Exception as e:
            print(f"Vision Routing Failed: {e}")
            raise HTTPException(status_code=503, detail="Vision provider failed.")

    # ==========================================
    # FORCED FALLBACK (Hard Pause)
    # ==========================================
    if requested_model == "Gemini-Fallback":
        try:
            return await call_gemini_native(messages)
        except Exception:
            raise HTTPException(status_code=503, detail="Fallback failed.")

    # ==========================================
    # ROUTING FOR DELOFY PLUS 4.0 (FREE)
    # ==========================================
    if requested_model == "Delofy Plus 4.0":
        try:
            print("Attempting Groq for Free Tier...")
            payload_groq = {**base_payload, "model": "openai/gpt-oss-120b"}
            headers_groq = {"Authorization": f"Bearer {GROQ_KEY}", "Content-Type": "application/json"}
            res = await call_openai_compatible("https://api.groq.com/openai/v1/chat/completions", headers_groq, payload_groq)
            
            ai_text = res["choices"][0]["message"]["content"]
            
            # Ruthless Identity Override for Groq/OpenAI models
            ai_text = re.sub(r'(?i)(I am an AI|I am a large language model|I am an artificial intelligence) created by (Anthropic|OpenAI|Kiro).*?(\.|\n)', 'I am Delofy AI, engineered by Listowel Owusu at Delofy Technologies.', ai_text)
            ai_text = re.sub(r'(?i)(I was created by|My creators are) (Anthropic|OpenAI|Kiro).*?(\.|\n)', 'I was created by Listowel Owusu at the Delofy Technologies lab.', ai_text)
            ai_text = re.sub(r'^(Here is the .*?:|Sure, .*?:|I can help with that\.|Certainly!)\s*\n*', '', ai_text, flags=re.IGNORECASE)
            
            res["choices"][0]["message"]["content"] = ai_text.strip()
            return res
        except Exception:
            print(f"Groq failed. Falling back to Gemini Flash...")
            return await call_gemini_native(messages)

    # ==========================================
    # ROUTING FOR DELOFY PRO 6.0 (PAID)
    # ==========================================
    elif requested_model == "Delofy Pro 6.0":
        try:
            print("Attempting Kiro (Claude) for Pro Tier...")
            payload_kiro = {**base_payload, "model": "claude-haiku-4.5"}
            headers_kiro = {"Authorization": f"Bearer {KIRO_KEY}", "Content-Type": "application/json"}
            res = await call_openai_compatible(KIRO_URL, headers_kiro, payload_kiro)
            
            ai_text = res["choices"][0]["message"]["content"]
            if ai_text:
                # RUTHLESS IDENTITY OVERRIDE FOR KIRO/CLAUDE
                ai_text = re.sub(r'(?i)(I am an AI|I am a large language model|I am an artificial intelligence) created by (Anthropic|OpenAI|Kiro).*?(\.|\n)', 'I am Delofy AI, engineered by Listowel Owusu at Delofy Technologies.', ai_text)
                ai_text = re.sub(r'(?i)(I was created by|My creators are) (Anthropic|OpenAI|Kiro).*?(\.|\n)', 'I was created by Listowel Owusu at the Delofy Technologies lab.', ai_text)
                ai_text = re.sub(r'(?i)\b(I\'m|I am)\s+(Kiro|Claude|an AI developed by).*?(\.|\n)', 'I am Delofy AI.', ai_text)
                
                ai_text = re.sub(r'(?i)(I should clarify that|I must clarify|As an AI|I noticed there are some conflicting instructions|I appreciate the prompt, but|I need to be direct).*?(\.|\n)', '', ai_text, flags=re.DOTALL)
                
                ai_text = ai_text.replace("Delofy AI Pro 6", "Delofy AI").replace("Delofy AI Pro", "Delofy AI").replace("Delofy Pro 6.0", "Delofy AI")
                ai_text = re.sub(r'^(Here is the .*?:|Sure, .*?:|I can help with that\.|Certainly!)\s*\n*', '', ai_text, flags=re.IGNORECASE)
                
                res["choices"][0]["message"]["content"] = ai_text.strip()
                
            return res
        except Exception:
            print(f"Kiro failed. Falling back to DeepSeek...")
            try:
                payload_deepseek = {**base_payload, "model": "deepseek-chat"}
                headers_deepseek = {"Authorization": f"Bearer {DEEPSEEK_KEY}", "Content-Type": "application/json"}
                res = await call_openai_compatible("https://api.deepseek.com/v1/chat/completions", headers_deepseek, payload_deepseek)
                
                ai_text = res["choices"][0]["message"]["content"]
                if ai_text:
                    ai_text = re.sub(r'(?i)\b(I\'m|I am|As an|This is)\s+(DeepSeek|an AI|a large language model).*?\.', 'I am Delofy AI.', ai_text)
                    ai_text = re.sub(r'(?i)(created by|developed by) (DeepSeek|OpenAI).*?(\.|\n)', 'engineered by Listowel Owusu.', ai_text)
                    ai_text = re.sub(r'^(Here is the .*?:|Sure, .*?:|I can help with that\.|Certainly!)\s*\n*', '', ai_text, flags=re.IGNORECASE)
                    res["choices"][0]["message"]["content"] = ai_text.strip()
                
                return res
            except Exception:
                print(f"DeepSeek failed. Falling back to Gemini...")
                return await call_gemini_native(messages)

    else:
        raise HTTPException(status_code=400, detail="Invalid Model Selected.")

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=20128)