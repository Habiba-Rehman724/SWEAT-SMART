import { Router } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";

const router = Router();

router.post("/meal-plan", async (req, res) => {
  try {
    const { calories, goal, restrictions = [], healthConditions = [], daysCount = 7 } = req.body;

    const prompt = `Create a ${daysCount}-day meal plan for someone with the following:
- Daily calorie goal: ${calories} kcal
- Fitness goal: ${goal}
- Dietary restrictions: ${restrictions.length ? restrictions.join(", ") : "none"}
- Health conditions: ${healthConditions.length ? healthConditions.join(", ") : "none"}

Respond with ONLY a valid JSON object with this structure:
{
  "plan": "brief summary of the meal plan approach",
  "days": [
    {
      "day": "Monday",
      "totalCalories": 2000,
      "meals": [
        {
          "type": "Breakfast",
          "name": "Oatmeal with Berries",
          "calories": 400,
          "protein": 15,
          "carbs": 65,
          "fat": 8,
          "ingredients": ["1 cup oats", "1/2 cup blueberries", "1 tbsp honey"]
        }
      ]
    }
  ]
}
Generate exactly ${daysCount} days. Keep meals practical and nutritious.`;

    const response = await openai.chat.completions.create({
      model: "gpt-5-mini",
      max_completion_tokens: 4096,
      messages: [{ role: "user", content: prompt }],
    });

    const content = response.choices[0]?.message?.content ?? "{}";
    const cleaned = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    const mealPlan = JSON.parse(cleaned);
    res.json(mealPlan);
  } catch (err) {
    req.log?.error({ err }, "Meal plan generation error");
    res.status(500).json({ error: "Failed to generate meal plan" });
  }
});

router.post("/workout", async (req, res) => {
  try {
    const {
      fitnessLevel,
      goal,
      targetAreas = [],
      healthConditions = [],
      durationMinutes = 45,
      equipment = [],
    } = req.body;

    const prompt = `Create a personalized workout plan for:
- Fitness level: ${fitnessLevel}
- Goal: ${goal}
- Target body areas: ${targetAreas.length ? targetAreas.join(", ") : "full body"}
- Health conditions/injuries: ${healthConditions.length ? healthConditions.join(", ") : "none"}
- Duration: ${durationMinutes} minutes
- Available equipment: ${equipment.length ? equipment.join(", ") : "bodyweight only"}

Respond with ONLY a valid JSON object:
{
  "plan": "brief overview of the workout approach",
  "exercises": [
    {
      "name": "Push-ups",
      "sets": 3,
      "reps": "10-12",
      "duration": "",
      "targetArea": "chest",
      "instructions": "Keep your core tight, lower chest to ground, push back up"
    },
    {
      "name": "Plank",
      "sets": 3,
      "reps": "",
      "duration": "30 seconds",
      "targetArea": "core",
      "instructions": "Maintain straight line from head to heels"
    }
  ]
}
Include ${Math.max(5, Math.floor(durationMinutes / 5))} exercises appropriate for the conditions listed.`;

    const response = await openai.chat.completions.create({
      model: "gpt-5-mini",
      max_completion_tokens: 2048,
      messages: [{ role: "user", content: prompt }],
    });

    const content = response.choices[0]?.message?.content ?? "{}";
    const cleaned = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    const workout = JSON.parse(cleaned);
    res.json(workout);
  } catch (err) {
    req.log?.error({ err }, "Workout generation error");
    res.status(500).json({ error: "Failed to generate workout" });
  }
});

router.post("/health-advice", async (req, res) => {
  try {
    const { age, gender, bmi, conditions = [], medications = [], goals = [] } = req.body;

    const prompt = `Provide personalized health and fitness advice for:
- Age: ${age} years
- Gender: ${gender || "not specified"}
- BMI: ${bmi} (${bmi < 18.5 ? "underweight" : bmi < 25 ? "normal weight" : bmi < 30 ? "overweight" : "obese"})
- Medical conditions: ${conditions.length ? conditions.join(", ") : "none"}
- Current medications: ${medications.length ? medications.join(", ") : "none"}
- Health goals: ${goals.length ? goals.join(", ") : "general wellness"}

Respond with ONLY a valid JSON object:
{
  "advice": "personalized health advice paragraph (2-3 sentences)",
  "recommendations": [
    "Specific recommendation 1",
    "Specific recommendation 2",
    "Specific recommendation 3",
    "Specific recommendation 4",
    "Specific recommendation 5"
  ],
  "warnings": [
    "Important warning if any medical condition requires special attention"
  ]
}
Make advice evidence-based and considerate of the medical conditions listed.`;

    const response = await openai.chat.completions.create({
      model: "gpt-5-mini",
      max_completion_tokens: 1024,
      messages: [{ role: "user", content: prompt }],
    });

    const content = response.choices[0]?.message?.content ?? "{}";
    const cleaned = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    const advice = JSON.parse(cleaned);
    res.json(advice);
  } catch (err) {
    req.log?.error({ err }, "Health advice error");
    res.status(500).json({ error: "Failed to generate health advice" });
  }
});

export default router;
