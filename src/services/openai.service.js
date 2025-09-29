const OpenAI = require("openai");
const { OPENAI_API_KEY } = require("../constants");

const client = new OpenAI({
  apiKey: OPENAI_API_KEY,
});

/**
 * Generate structured MRO inventory item data from a plain text description
 * using GPT-4.1 model.
 *
 * @param {string} description - Raw text describing the MRO item
 * @returns {Promise<Object>} - Parsed JSON object for database insertion
 */
async function generateMROItem(description) {
  try {
    const response = await client.chat.completions.create({
      model: "gpt-4.1",
      messages: [
        {
          role: "system",
          content: `You are an assistant that validates and converts free-text 
      descriptions of products into structured JSON for inventory.

      Rules:
      1. If the description refers to a sellable product (ANY category: MRO, consumer goods, cosmetics, electronics, etc.), return {"valid": true, "item": {...}}.
      2. If it is NOT a product (e.g. a task, service, action, or abstract idea), return {"valid": false, "reason": "..."}.
      3. Always provide safe defaults for missing fields so the item matches the Item entity schema.`,
        },
        {
          role: "user",
          content: `Description: "${description}"

Schema:
{
  "name": "varchar(255)",
  "description": "text",
  "image": "varchar(2550000)",
  "sku": "varchar(100)",
  "barcode": "varchar(255)",
  "quantity": "int",
  "minQuantity": "int",
  "unit": "varchar(50)",
  "price": "decimal(precision(12))",
  "currency": "varchar(10)",
  "qrCode": "varchar(255)",
  "category": "varchar(100)",
  "brand": "varchar(100)",
  "expiryDate": "date"
}`,
        },
      ],
      temperature: 0.2,
      response_format: { type: "json_object" },
    });

    const parsed = JSON.parse(response.choices[0].message.content);

    if (!parsed.valid) {
      throw new Error(parsed.reason || "Invalid description for an item");
    }

    // ✅ Apply defaults to ensure DB constraints are respected
    const item = {
      name: parsed.item.name || "Unnamed Item",
      description: parsed.item.description || "",
      image: parsed.item.image || null,
      sku:
        parsed.item.sku ||
        `sku_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      barcode:
        parsed.item.barcode ||
        `bc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      quantity: Number(parsed.item.quantity) || 0,
      minQuantity: Number(parsed.item.minQuantity) || 0,
      unit: parsed.item.unit || "pcs",
      price: Number(parsed.item.price) || 0,
      currency: parsed.item.currency || "USD",
      qrCode: parsed.item.qrCode || null,
      category: parsed.item.category || null,
      brand: parsed.item.brand || null,
      expiryDate: parsed.item.expiryDate || null,
    };

    return item;
  } catch (error) {
    console.error("❌ Error generating MRO item:", error);
    throw error;
  }
}

module.exports = {
  generateMROItem,
};
