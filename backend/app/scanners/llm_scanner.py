from dotenv import load_dotenv
import os
import json
from groq import Groq

load_dotenv()

def detect_contextual_pii(text):

    api_key = os.getenv("GROQ_API_KEY")

    if not api_key:
        return []

    client = Groq(api_key=api_key)

    prompt = f"""
    Detect personal information in this text.

    Return only JSON.

    Example:

    [
      {{
        "type": "PERSON_NAME",
        "value": "Rahul Sharma"
      }}
    ]

    Text:
    {text}
    """

    try:

        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {
                    "role": "user",
                    "content": prompt
                }
            ],
            temperature=0
        )

        content = response.choices[0].message.content
        print("RAW LLM RESPONSE:")
        print(content)

        content = content.replace("```json", "")
        content = content.replace("```", "")
        content = content.strip()

        return json.loads(content)

    except Exception as e:
        print("LLM ERROR:", e)
        return []