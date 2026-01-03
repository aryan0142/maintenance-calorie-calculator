from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from pathlib import Path

app = FastAPI()

# Enable CORS for frontend-backend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount static files (CSS, JS)
app.mount("/static", StaticFiles(directory="static"), name="static")


# Data model for calculator input
class CalorieInput(BaseModel):
    gender: str  # "male" or "female"
    age: int
    height_unit: str  # "metric" or "us"
    height_cm: float = None  # centimeters (if metric)
    height_feet: int = None  # feet (if US)
    height_inches: float = None  # inches (if US)
    weight_unit: str  # "metric" or "us"
    weight_kg: float = None  # kilograms (if metric)
    weight_lbs: float = None  # pounds (if US)
    activity_level: str


# Serve the main HTML page
@app.get("/", response_class=HTMLResponse)
async def read_root():
    html_file = Path("templates/index.html")
    return html_file.read_text()


# Calculate calories and macros
@app.post("/calculate")
async def calculate_calories(data: CalorieInput):
    # Step 1: Convert height to centimeters
    if data.height_unit == "us":
        height_cm = (data.height_feet * 12 + data.height_inches) * 2.54
    else:
        height_cm = data.height_cm
    
    # Step 2: Convert weight to kilograms
    if data.weight_unit == "us":
        weight_kg = data.weight_lbs * 0.453592
    else:
        weight_kg = data.weight_kg
    
    # Step 3: Calculate BMR using Mifflin-St Jeor equation
    # This is the standard formula for Basal Metabolic Rate
    if data.gender == "male":
        bmr = 10 * weight_kg + 6.25 * height_cm - 5 * data.age + 5
    else:  # female
        bmr = 10 * weight_kg + 6.25 * height_cm - 5 * data.age - 161
    
    # Step 4: Apply activity multipliers
    # These multipliers estimate total energy expenditure based on lifestyle
    activity_multipliers = {
        "sedentary": 1.2,          # Little to no exercise
        "lightly_active": 1.375,    # 1-3 days/week
        "moderately_active": 1.55,   # 3-5 days/week
        "very_active": 1.725,       # 6-7 days/week
        "athlete": 1.9              # Professional athlete / 2x training
    }
    
    maintenance_calories = bmr * activity_multipliers[data.activity_level]
    
    # Step 5: Calculate fat loss and muscle gain calories
    # Body recomposition standards: -20% for loss, +15% for gain
    fat_loss_calories = maintenance_calories * 0.8  # -20%
    muscle_gain_calories = maintenance_calories * 1.15  # +15%
    
    # Step 6: Calculate macros for each goal
    def calculate_macros(total_calories, weight_kg):
        # Protein: 2.0 grams per kg bodyweight (highly recommended for muscle retention)
        protein_grams = 2.0 * weight_kg
        protein_calories = protein_grams * 4
        
        # Fat: 25% of total calories (essential for hormone health)
        fat_calories = total_calories * 0.25
        fat_grams = fat_calories / 9
        
        # Carbs: remaining calories (fuel for performance)
        carb_calories = total_calories - protein_calories - fat_calories
        carb_grams = carb_calories / 4
        
        # We use round(x, 1) to keep the numbers clean for the user
        return {
            "protein": round(protein_grams, 1),
            "fat": round(fat_grams, 1),
            "carbs": round(carb_grams, 1)
        }
    
    # Calculate macros for maintenance
    maintenance_macros = calculate_macros(maintenance_calories, weight_kg)
    fat_loss_macros = calculate_macros(fat_loss_calories, weight_kg)
    muscle_gain_macros = calculate_macros(muscle_gain_calories, weight_kg)
    
    # Return results
    return {
        "maintenance": {
            "calories": round(maintenance_calories),
            "macros": maintenance_macros
        },
        "fat_loss": {
            "calories": round(fat_loss_calories),
            "macros": fat_loss_macros
        },
        "muscle_gain": {
            "calories": round(muscle_gain_calories),
            "macros": muscle_gain_macros
        }
    }
