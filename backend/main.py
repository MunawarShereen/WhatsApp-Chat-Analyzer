from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import preprocessor, helper
import io
import base64
import pandas as pd

app = FastAPI()

# React se communication allow karne ke liye CORS settings
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Production mein yahan React ka URL dalna hoga
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory storage (For demo purposes)
# Real project mein aap ise session ya temporary files mein save kar sakte hain
db = {"df": None}

class AnalyzeRequest(BaseModel):
    selected_user: str

@app.post("/upload")
async def upload_chat(file: UploadFile = File(...)):
    try:
        # File read karna
        content = await file.read()
        data = content.decode("utf-8")
        print("File content received for preprocessing.")
        # Preprocess logic call karna
        df = preprocessor.preprocess(data)
        db["df"] = df  # Store in memory

        # Unique users nikaalna
        user_list = df['user'].unique().tolist()
        if 'group_notification' in user_list:
            user_list.remove('group_notification')
        user_list.sort()
        user_list.insert(0, "Overall")

        return {"users": user_list}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/analyze")
async def analyze_chat(request: AnalyzeRequest):
    df = db.get("df")
    if df is None:
        raise HTTPException(status_code=400, detail="Pehle file upload karein.")

    user = request.selected_user

    # 1. Basic Stats
    num_messages, words, num_media, num_links = helper.fetch_stats(user, df)

    # 2. Timelines (Converting DF to JSON)
    monthly_timeline = helper.monthly_timeline(user, df).to_dict(orient='records')
    daily_timeline = helper.daily_timeline(user, df).to_dict(orient='records')
    
    # 3. Activity Maps
    busy_day = helper.week_activity_map(user, df).to_dict()
    busy_month = helper.month_activity_map(user, df).to_dict()

    # 4. WordCloud (Base64 conversion)
    df_wc = helper.create_wordcloud(user, df)
    img_buf = io.BytesIO()
    df_wc.to_image().save(img_buf, format='PNG')
    wordcloud_base64 = base64.b64encode(img_buf.getvalue()).decode()

    # 5. Most Common Words & Emojis
    common_words = helper.most_common_words(user, df)
    common_words.columns = ['word', 'count'] # Naming for frontend
    
    emojis = helper.emoji_helper(user, df)
    emojis.columns = ['emoji', 'count']
    print("Analysis complete, sending response.")
    return {
        "stats": {
            "messages": num_messages,
            "words": words,
            "media": num_media,
            "links": num_links
        },
        "charts": {
            "monthly_timeline": monthly_timeline,
            "daily_timeline": daily_timeline,
            "busy_day": busy_day,
            "busy_month": busy_month,
            "wordcloud": wordcloud_base64
        },
        "analysis": {
            "common_words": common_words.to_dict(orient='records'),
            "emojis": emojis.to_dict(orient='records')
        }
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)