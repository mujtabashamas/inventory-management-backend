// Helper function to create proxied image URL for images that might be blocked
const createProxiedImageUrl = (imageUrl, req) => {
  if (!imageUrl) return "";

  try {
    // Check if it's a valid URL
    new URL(imageUrl);

    // Create the proxy URL
    const protocol =
      req.headers["x-forwarded-proto"] ||
      (req.connection?.encrypted ? "https" : "http");
    const host = req.headers.host;
    const baseUrl = `${protocol}://${host}`;

    return `${baseUrl}/api/proxy-image?url=${encodeURIComponent(imageUrl)}`;
  } catch (error) {
    console.log("Error creating proxied image URL:", error.message);
    return imageUrl; // Return original if proxy creation fails
  }
};

// Helper function to detect if a site is powered by Shopify
const isShopifyStore = (html) => {
  const shopifyIndicators = [
    /Shopify\.theme/i,
    /shopify\.com/i,
    /cdn\.shopify\.com/i,
    /Shopify\.shop/i,
    /window\.Shopify/i,
    /<meta[^>]*name=["']generator["'][^>]*content=["'][^"']*Shopify[^"']*["']/i,
    /shopify-section/i,
    /shopify\.analytics/i,
    /monorail-edge\.shopifysvc\.com/i,
    /checkout\.shopify\.com/i,
  ];

  return shopifyIndicators.some((indicator) => indicator.test(html));
};

// Helper function to extract Shopify product data
const extractShopifyData = (html) => {
  let shopifyData = {};

  // Try to extract from window.ShopifyAnalytics or similar objects
  const shopifyScriptMatch = html.match(
    /window\.ShopifyAnalytics[^}]+meta[^}]+product[^}]+/gi
  );
  if (shopifyScriptMatch) {
    try {
      // Extract product info from analytics data
      const productMatch = shopifyScriptMatch[0].match(/"product":\s*{[^}]+}/);
      if (productMatch) {
        const productStr = productMatch[0].replace('"product":', "");
        const productObj = JSON.parse(productStr);
        shopifyData.title = productObj.title;
        shopifyData.price = productObj.price;
        shopifyData.brand = productObj.vendor;
        shopifyData.category = productObj.type;
      }
    } catch (e) {
      console.log("Error parsing Shopify analytics data:", e.message);
    }
  }

  // Try to extract from product JSON data
  const productJsonMatch = html.match(
    /<script[^>]*type=["']application\/json["'][^>]*data-product-json[^>]*>([^<]*)<\/script>/i
  );
  if (productJsonMatch) {
    try {
      const productData = JSON.parse(productJsonMatch[1]);
      shopifyData.title = productData.title || shopifyData.title;
      shopifyData.description =
        productData.description || shopifyData.description;
      shopifyData.brand = productData.vendor || shopifyData.brand;
      shopifyData.category = productData.product_type || shopifyData.category;

      if (productData.variants && productData.variants[0]) {
        shopifyData.price = (productData.variants[0].price / 100).toString(); // Shopify stores price in cents
      }

      if (productData.images && productData.images[0]) {
        shopifyData.image = productData.images[0];
      }
    } catch (e) {
      console.log("Error parsing Shopify product JSON:", e.message);
    }
  }

  // Common Shopify CSS selectors and patterns
  const shopifySelectors = [
    // Title selectors
    {
      field: "title",
      patterns: [
        /class=["'][^"']*product[_-]?title[^"']*["'][^>]*>([^<]+)</gi,
        /class=["'][^"']*product[_-]?name[^"']*["'][^>]*>([^<]+)</gi,
        /class=["'][^"']*h1[^"']*["'][^>]*>([^<]+)</gi,
        /<h1[^>]*class=["'][^"']*product[^"']*["'][^>]*>([^<]+)</gi,
      ],
    },
    // Price selectors
    {
      field: "price",
      patterns: [
        /class=["'][^"']*price[^"']*["'][^>]*>([^<]+)</gi,
        /class=["'][^"']*money[^"']*["'][^>]*>([^<]+)</gi,
        /data-price[^>]*>([^<]+)</gi,
        /<span[^>]*class=["'][^"']*price[^"']*["'][^>]*>([^<]+)</gi,
      ],
    },
    // Description selectors
    {
      field: "description",
      patterns: [
        /class=["'][^"']*product[_-]?description[^"']*["'][^>]*>([^<]+)</gi,
        /class=["'][^"']*rte[^"']*["'][^>]*>([^<]+)</gi,
        /class=["'][^"']*product[_-]?content[^"']*["'][^>]*>([^<]+)</gi,
      ],
    },
    // Brand/Vendor selectors
    {
      field: "brand",
      patterns: [
        /class=["'][^"']*vendor[^"']*["'][^>]*>([^<]+)</gi,
        /class=["'][^"']*brand[^"']*["'][^>]*>([^<]+)</gi,
        /class=["'][^"']*product[_-]?vendor[^"']*["'][^>]*>([^<]+)</gi,
      ],
    },
  ];

  // Apply Shopify-specific selectors
  shopifySelectors.forEach((selector) => {
    if (!shopifyData[selector.field]) {
      for (const pattern of selector.patterns) {
        const matches = html.match(pattern);
        if (matches && matches[1]) {
          shopifyData[selector.field] = matches[1].trim();
          break;
        }
      }
    }
  });

  return shopifyData;
};

// Helper function to extract product data from HTML using regex
const extractProductData = (html, url) => {
  // Initialize default product data
  let productData = {
    title: "",
    description: "",
    price: "",
    image: "",
    category: "",
    brand: "",
    availability: "",
    rating: "",
    reviews: "",
  };

  // Helper function to extract content between tags
  const extractContent = (regex, html, group = 1) => {
    const match = html.match(regex);
    return match ? match[group].trim() : "";
  };

  // Helper function to extract meta tag content
  const extractMeta = (property, html) => {
    const regex = new RegExp(
      `<meta[^>]*(?:property|name)=["']${property}["'][^>]*content=["']([^"']*?)["']`,
      "i"
    );
    return extractContent(regex, html);
  };

  // Check if this is a Shopify store first
  const isShopify = isShopifyStore(html);
  console.log("Is Shopify store:", isShopify);

  // If it's a Shopify store, use Shopify-specific extraction first
  if (isShopify) {
    const shopifyData = extractShopifyData(html);
    console.log("Shopify extracted data:", shopifyData);

    // Merge Shopify data with product data
    Object.keys(shopifyData).forEach((key) => {
      if (shopifyData[key] && shopifyData[key].trim()) {
        productData[key] = shopifyData[key];
      }
    });
  }

  // Extract basic meta information (works for most sites) - use as fallback
  if (!productData.title) {
    productData.title =
      extractMeta("og:title", html) ||
      extractMeta("twitter:title", html) ||
      extractContent(/<title[^>]*>([^<]*)<\/title>/i, html) ||
      extractContent(/<h1[^>]*>([^<]*)<\/h1>/i, html);
  }

  if (!productData.description) {
    productData.description =
      extractMeta("og:description", html) ||
      extractMeta("description", html) ||
      extractMeta("twitter:description", html);
  }

  if (!productData.image) {
    productData.image =
      extractMeta("og:image", html) || extractMeta("twitter:image", html);
  }

  // Try to extract JSON-LD structured data
  const jsonLdMatch = html.match(
    /<script[^>]*type=["']application\/ld\+json["'][^>]*>([^<]*)<\/script>/gi
  );
  if (jsonLdMatch) {
    for (const script of jsonLdMatch) {
      try {
        const jsonContent = script
          .replace(/<script[^>]*>/, "")
          .replace(/<\/script>/, "");
        const jsonLd = JSON.parse(jsonContent);

        // Handle array of JSON-LD objects
        const products = Array.isArray(jsonLd) ? jsonLd : [jsonLd];

        for (const item of products) {
          if (item["@type"] === "Product" || item.product) {
            const product = item.product || item;
            productData.title = product.name || productData.title;
            productData.description =
              product.description || productData.description;
            productData.price =
              product.offers?.price || product.price || productData.price;
            productData.image = product.image || productData.image;
            productData.brand =
              product.brand?.name || product.brand || productData.brand;
            break;
          }
        }
      } catch (e) {
        console.log("Error parsing JSON-LD:", e.message);
      }
    }
  }

  // Site-specific extraction patterns
  if (url.includes("amazon.com")) {
    // Amazon-specific patterns with better selectors
    if (!productData.title) {
      productData.title =
        extractContent(/id=["']productTitle["'][^>]*>([^<]*)</i, html) ||
        extractContent(
          /<span[^>]*id=["']productTitle["'][^>]*>([^<]*)<\/span>/i,
          html
        ) ||
        extractContent(
          /<h1[^>]*class=["'][^"']*product[^"']*["'][^>]*>([^<]*)<\/h1>/i,
          html
        );
    }

    if (!productData.price) {
      productData.price =
        extractContent(
          /class=["'][^"']*a-price-whole[^"']*["'][^>]*>([^<]*)</i,
          html
        ) ||
        extractContent(
          /class=["'][^"']*a-offscreen[^"']*["'][^>]*>([^<]*)</i,
          html
        ) ||
        extractContent(
          /<span[^>]*class=["'][^"']*a-price[^"']*["'][^>]*>([^<]*)<\/span>/i,
          html
        );
    }

    if (!productData.brand) {
      productData.brand =
        extractContent(/id=["']bylineInfo["'][^>]*>([^<]*)</i, html) ||
        extractContent(
          /class=["'][^"']*po-brand[^"']*["'][^>]*>([^<]*)</i,
          html
        );
    }

    if (!productData.image) {
      productData.image =
        extractContent(/id=["']landingImage["'][^>]*src=["']([^"']*)/i, html) ||
        extractContent(
          /class=["'][^"']*a-dynamic-image[^"']*["'][^>]*src=["']([^"']*)/i,
          html
        ) ||
        extractContent(/data-old-hires=["']([^"']*)/i, html);
    }

    if (!productData.description) {
      productData.description =
        extractContent(
          /id=["']feature-bullets["'][^>]*>[\s\S]*?<span[^>]*>([^<]*)</i,
          html
        ) ||
        extractContent(
          /id=["']productDescription["'][^>]*>[\s\S]*?<p[^>]*>([^<]*)</i,
          html
        );
    }
  } else if (url.includes("shopify") || html.includes("Shopify") || isShopify) {
    // Shopify-specific patterns
    productData.title =
      productData.title ||
      extractContent(
        /class=["'][^"']*product[_-]?title[^"']*["'][^>]*>([^<]*)</i,
        html
      );
    productData.price =
      productData.price ||
      extractContent(/class=["'][^"']*price[^"']*["'][^>]*>([^<]*)</i, html);
  } else if (url.includes("etsy.com")) {
    // Etsy-specific patterns
    productData.title =
      productData.title ||
      extractContent(
        /data-test-id=["']listing-page-title["'][^>]*>([^<]*)</i,
        html
      );
    productData.price =
      productData.price ||
      extractContent(
        /class=["'][^"']*currency-value[^"']*["'][^>]*>([^<]*)</i,
        html
      );
  }

  // Generic price extraction if not found
  if (!productData.price) {
    const pricePatterns = [
      /\$[\d,]+\.?\d*/g,
      /£[\d,]+\.?\d*/g,
      /€[\d,]+\.?\d*/g,
      /class=["'][^"']*price[^"']*["'][^>]*>([^<]*)</i,
      /data-price=["']([^"']*)/i,
    ];

    for (const pattern of pricePatterns) {
      const match = html.match(pattern);
      if (match) {
        productData.price = match[0] || match[1];
        break;
      }
    }
  }

  // Clean up the data with proper error handling
  try {
    // Ensure all fields are strings before processing
    productData.title = (productData.title || "")
      .toString()
      .replace(/&[^;]+;/g, "")
      .substring(0, 200);
    productData.description = (productData.description || "")
      .toString()
      .replace(/&[^;]+;/g, "")
      .substring(0, 500);
    productData.price = (productData.price || "")
      .toString()
      .replace(/[^\d.,]/g, "");
    productData.brand = (productData.brand || "").toString().substring(0, 100);
    productData.category = (productData.category || "")
      .toString()
      .substring(0, 100);

    // Handle image URL - simple and robust approach
    if (productData.image) {
      // Handle case where image might be an array (from JSON-LD)
      if (Array.isArray(productData.image)) {
        productData.image = productData.image[0];
      }

      // Ensure it's a string and clean it
      productData.image = (productData.image || "").toString().trim();

      if (productData.image) {
        try {
          // Test if it's already a valid absolute URL
          new URL(productData.image);
          // If we get here, it's already a valid absolute URL - keep it as is
        } catch (urlError) {
          // Not a valid absolute URL, so we need to make it absolute
          try {
            const baseUrl = new URL(url);

            if (productData.image.startsWith("//")) {
              // Protocol-relative URL: //domain.com/path
              productData.image = baseUrl.protocol + productData.image;
            } else if (productData.image.startsWith("/")) {
              // Absolute path: /path/to/image
              productData.image = baseUrl.origin + productData.image;
            } else {
              // Relative path: image.jpg or path/image.jpg
              const basePath = baseUrl.pathname.endsWith("/")
                ? baseUrl.pathname
                : baseUrl.pathname.replace(/\/[^\/]*$/, "/");
              productData.image = baseUrl.origin + basePath + productData.image;
            }

            // Validate the final URL
            new URL(productData.image);
          } catch (constructError) {
            console.log(
              "Could not construct valid image URL:",
              constructError.message,
              "Original:",
              productData.image
            );
            // If all else fails, keep the original
          }
        }
      }
    }

    // Ensure all fields have fallback values
    productData.title = productData.title || "Product Title";
    productData.description =
      productData.description || "Product description not available";
    productData.price = productData.price || "0.00";
    productData.brand = productData.brand || "Unknown Brand";
    productData.category = productData.category || "General";
    productData.image = productData.image || "";
  } catch (cleanupError) {
    console.error("Error cleaning up product data:", cleanupError);

    // Return safe fallback data
    productData = {
      title: "Product Title",
      description: "Product description not available",
      price: "0.00",
      image: "",
      category: "General",
      brand: "Unknown Brand",
      availability: "",
      rating: "",
      reviews: "",
    };
  }

  return productData;
};

module.exports = {
  createProxiedImageUrl,
  extractProductData,
};
