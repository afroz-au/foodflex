import { GoogleGenAI } from "@google/genai";
import { storage } from "../storage";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

interface FoodRecommendation {
  menuItemId: string;
  name: string;
  restaurant: string;
  price: string;
  reason: string;
  imageUrl: string;
}

export async function generateFoodRecommendations(
  query: string,
  restaurantIds?: string[]
): Promise<FoodRecommendation[]> {
  try {
    // Get menu items from specified restaurants or all restaurants
    let allMenuItems: any[] = [];
    
    if (restaurantIds && restaurantIds.length > 0) {
      for (const restaurantId of restaurantIds) {
        const items = await storage.getMenuItemsByRestaurant(restaurantId);
        const restaurant = await storage.getRestaurant(restaurantId);
        
        allMenuItems = allMenuItems.concat(
          items.map(item => ({
            ...item,
            restaurantName: restaurant?.name || 'Unknown Restaurant',
          }))
        );
      }
    } else {
      // Get items from all restaurants
      const restaurants = await storage.getAllRestaurants();
      for (const restaurant of restaurants) {
        const items = await storage.getMenuItemsByRestaurant(restaurant.id);
        allMenuItems = allMenuItems.concat(
          items.map(item => ({
            ...item,
            restaurantName: restaurant.name,
          }))
        );
      }
    }

    // Create menu context for AI
    const menuContext = allMenuItems.map(item => 
      `${item.name} - ${item.description} - $${item.price} - ${item.restaurantName} - Category: ${item.category}`
    ).join('\n');

    const systemPrompt = `You are a food recommendation AI assistant. Based on the user's query and the available menu items, recommend the most suitable dishes.

Available menu items:
${menuContext}

Guidelines:
- Recommend 2-3 items maximum
- Focus on items that match the user's preferences
- Provide a brief reason for each recommendation
- Return response as JSON array with this structure:
[{
  "menuItemId": "item_id",
  "name": "dish_name", 
  "restaurant": "restaurant_name",
  "price": "price_string",
  "reason": "why_this_matches_query",
  "imageUrl": "item_image_url"
}]`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: "array",
          items: {
            type: "object",
            properties: {
              menuItemId: { type: "string" },
              name: { type: "string" },
              restaurant: { type: "string" },
              price: { type: "string" },
              reason: { type: "string" },
              imageUrl: { type: "string" },
            },
            required: ["menuItemId", "name", "restaurant", "price", "reason", "imageUrl"],
          },
        },
      },
      contents: `User query: ${query}`,
    });

    const rawJson = response.text;
    
    if (rawJson) {
      const recommendations: FoodRecommendation[] = JSON.parse(rawJson);
      
      // Validate that recommended items actually exist
      const validRecommendations = recommendations.filter(rec => 
        allMenuItems.some(item => item.id === rec.menuItemId)
      );
      
      return validRecommendations;
    }
    
    throw new Error("Empty response from AI");
  } catch (error) {
    console.error('Gemini AI error:', error);
    throw error;
  }
}
