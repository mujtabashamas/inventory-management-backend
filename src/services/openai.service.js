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
      model: "gpt-4.1", // OpenAI modal 4.1
      messages: [
        {
          role: "system",
          content: `You are an assistant that converts free-text descriptions 
          of MRO (Maintenance, Repair, Operations) items into structured JSON 
          objects for database storage.`,
        },
        {
          role: "user",
          content: `Description: "${description}"

Return only valid JSON in the following schema:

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
  "expiryDate": "date",
  }
}`,
        },
      ],
      temperature: 0.2,
      response_format: { type: "json_object" }, // ensures JSON output
    });

    // Parse response
    const content = response.choices[0].message.content;
    return JSON.parse(content);
  } catch (error) {
    console.error("❌ Error generating MRO item:", error);
    throw error;
  }
}

module.exports = {
  generateMROItem,
};
