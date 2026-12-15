import express from 'express';
import OpenAI from 'openai';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { getSupabase } from '../lib/supabase.js';

const router = express.Router();

/* ---------- helpers ---------- */

function extractKeywords(text) {
  const stop = new Set([
    'i','me','my','a','an','the','is','are','was','were','be','been',
    'do','does','did','have','has','had','will','would','shall','should',
    'can','could','may','might','must','and','but','or','nor','not','no',
    'so','if','then','than','that','this','these','those','it','its',
    'of','in','on','at','to','for','with','by','from','up','about',
    'into','through','during','before','after','above','below','between',
    'out','off','over','under','again','further','once','here','there',
    'when','where','why','how','all','each','every','both','few','more',
    'most','other','some','such','any','only','own','same','very','just',
    'what','which','who','whom','show','find','get','tell','give','want',
    'need','looking','search','please','thanks','thank','hey','hi','hello',
    'you','your','we','our','they','them','their','much','many','also',
    'yes','yep','yeah','add','buy','purchase','cart','first','second','third','one','checkout'
  ]);
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !stop.has(w));
}

async function searchProducts(keywords, limit = 6) {
  const sb = getSupabase();

  /* Only show products from approved vendors */
  const { data: approvedVendors } = await sb
    .from('Vendor')
    .select('id')
    .eq('approvalStatus', 'approved');
  const vendorIds = (approvedVendors || []).map((v) => v.id);
  if (!vendorIds.length) return [];

  const { data: allProducts } = await sb
    .from('Product')
    .select('id, title, slug, price, description, images, categoryId, vendorId, active')
    .eq('active', true)
    .in('vendorId', vendorIds);

  if (!allProducts || !allProducts.length) return [];
  if (!keywords.length) return allProducts.slice(0, limit);

  // Score products based on keyword matches (Title match = 10 pts, Description = 2 pts)
  const scored = allProducts.map((p) => {
    let score = 0;
    let titleScore = 0;
    const titleLower = p.title.toLowerCase();
    const descLower = (p.description || '').toLowerCase();

    for (const kw of keywords) {
      let stem = kw;
      if (kw.endsWith('ies') && kw.length > 4) stem = kw.slice(0, -3) + 'y';
      else if ((kw.endsWith('oes') || kw.endsWith('ses') || kw.endsWith('ches') || kw.endsWith('shes') || kw.endsWith('xes')) && kw.length > 4) stem = kw.slice(0, -2);
      else if (kw.endsWith('s') && kw.length > 3 && !kw.endsWith('ss')) stem = kw.slice(0, -1);

      if (titleLower.includes(kw)) { titleScore += 10; score += 10; }
      else if (titleLower.includes(stem)) { titleScore += 8; score += 8; }

      if (descLower.includes(kw)) score += 2;
      else if (descLower.includes(stem)) score += 1;
    }
    return { product: p, score, titleScore };
  });

  // Only return products that have a direct title match (titleScore > 0)
  const matches = scored.filter((s) => s.titleScore > 0).sort((a, b) => b.score - a.score);
  if (matches.length > 0) {
    return matches.map((m) => m.product).slice(0, limit);
  }
  return [];
}

async function enrichProducts(products) {
  if (!products.length) return [];
  const sb = getSupabase();
  const categoryIds = [...new Set(products.map((p) => p.categoryId).filter(Boolean))];
  const vendorIds = [...new Set(products.map((p) => p.vendorId).filter(Boolean))];

  const [catRes, venRes] = await Promise.all([
    categoryIds.length
      ? sb.from('Category').select('id, name, slug').in('id', categoryIds)
      : { data: [] },
    vendorIds.length
      ? sb.from('Vendor').select('id, storeName, slug').in('id', vendorIds)
      : { data: [] },
  ]);

  const catMap = Object.fromEntries((catRes.data || []).map((c) => [c.id, c]));
  const venMap = Object.fromEntries((venRes.data || []).map((v) => [v.id, v]));

  return products.map((p) => ({
    id: p.id,
    name: p.title,
    title: p.title,
    slug: p.slug,
    price: p.price,
    description: p.description,
    image: Array.isArray(p.images) && p.images.length ? p.images[0] : null,
    category: catMap[p.categoryId]?.name || null,
    vendor: venMap[p.vendorId]?.storeName || null,
    vendorSlug: venMap[p.vendorId]?.slug || null,
  }));
}

/* ---------- route ---------- */

const SYSTEM_PROMPT = `You are a warm, helpful, and human-like AI Shopping Assistant for KTU E-MARKET, a premium campus ecommerce marketplace. Respond naturally, conversationally, and warmly like a friendly human store assistant.

Core Rules:
1. Always speak naturally and conversationally. Never sound robotic.
2. Cite real products, prices (in GH₵), and seller store names directly from the live database context provided.
3. When recommending items, describe them naturally (e.g. "We have the Wireless Noise-Canceling Headphones Pro for GH₵199.99, sold by Luxe Goods Co.").
4. If a user asks to buy or add an item to their cart, include [ACTION:ADD_TO_CART:product_id] with the exact product ID.`;

function buildContextBlock(products, isExactMatch, systemStats, userSearched, previousProducts) {
  let ctx = `\n[LIVE DATABASE STATE]\n`;
  ctx += `- Product Categories: ${systemStats.categories.join(', ') || 'None'}\n`;
  ctx += `- Approved Vendor Stores: ${systemStats.vendors.join(', ') || 'None'}\n\n`;

  if (previousProducts && previousProducts.length > 0) {
    const prevLines = previousProducts.map(
      (p, i) => `${i + 1}. "${p.name}" (ID: ${p.id}) — GH₵${Number(p.price).toFixed(2)}`
    );
    ctx += `[PREVIOUSLY DISCUSSED PRODUCTS]\n${prevLines.join('\n')}\n\n`;
  }

  if (products.length > 0) {
    const lines = products.map(
      (p, i) => `${i + 1}. "${p.name}" (ID: ${p.id}) — GH₵${Number(p.price).toFixed(2)} | Category: ${p.category || 'General'} | Vendor: ${p.vendor || 'Campus Seller'} | Description: ${p.description || ''}`
    );
    ctx += `[LIVE MATCHING PRODUCTS FROM DATABASE]\n${lines.join('\n')}\n`;
  } else if (userSearched) {
    ctx += `[SEARCH STATUS: No direct product matches found in database for this query.]\n`;
  }
  return ctx;
}

router.post('/chat', async (req, res) => {
  try {
    const apiKey = process.env.OPENAI_API_KEY;

    const { messages } = req.body;
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ message: 'messages array is required.' });
    }

    /* Keep only last 8 user/assistant turns to stay within token limits */
    const trimmed = messages.slice(-8).map((m) => ({
      role: m.role === 'user' ? 'user' : 'assistant',
      content: String(m.content || '').slice(0, 1000),
      products: m.products || undefined,
    }));

    /* Extract keywords from the latest user message */
    const latest = trimmed.filter((m) => m.role === 'user').pop();
    const latestText = latest ? latest.content : '';
    const keywords = latest ? extractKeywords(latestText) : [];
    const lower = latestText.toLowerCase();

    const sb = getSupabase();

    /* Fetch live system state from Database for ANY question */
    const [{ data: catData }, { data: venData }] = await Promise.all([
      sb.from('Category').select('name, slug').limit(30),
      sb.from('Vendor').select('id, storeName, slug').eq('approvalStatus', 'approved').limit(30)
    ]);

    const systemStats = {
      categories: (catData || []).map(c => c.name),
      vendors: (venData || []).map(v => v.storeName)
    };

    /* Determine if user is searching products or asking general questions */
    const isInformational = lower.includes('become') || lower.includes('seller') || lower.includes('open a shop') || lower.includes('how to order') || lower.includes('payment') || lower.includes('hello') || lower.includes('hi');
    
    const userSearched = keywords.length > 0 && !isInformational;
    let rawProducts = userSearched ? await searchProducts(keywords, 8) : [];
    let isExactMatch = userSearched && rawProducts.length > 0;

    const products = isExactMatch ? await enrichProducts(rawProducts) : [];

    const previousAssistantMsg = trimmed.filter((m) => m.role === 'assistant').pop();
    const previousProducts = previousAssistantMsg?.products || [];

    const geminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;

    /* Priority 1: If Gemini API Key is present, generate response with Google Gemini AI */
    if (geminiKey) {
      try {
        const genAI = new GoogleGenerativeAI(geminiKey);
        const contextBlock = buildContextBlock(products, isExactMatch, systemStats, userSearched, previousProducts);
        
        let result = null;
        const modelsToTry = ['gemini-2.0-flash', 'gemini-1.5-flash'];
        
        const chatHistory = trimmed.map((m) => ({
          role: m.role === 'user' ? 'user' : 'model',
          parts: [{ text: m.content }],
        }));

        for (const mName of modelsToTry) {
          try {
            const model = genAI.getGenerativeModel({
              model: mName,
              systemInstruction: SYSTEM_PROMPT + '\n\n' + contextBlock,
            });
            result = await model.generateContent({
              contents: chatHistory,
              generationConfig: {
                temperature: 0.7,
                maxOutputTokens: 600,
              },
            });
            if (result?.response) break;
          } catch (e) {
            console.warn(`[ai/chat] Gemini model ${mName} call error:`, e.message);
          }
        }

        if (result?.response) {
          let reply = result.response.text() || 'Sorry, I could not generate a response.';
          let action = null;
          const match = reply.match(/\[ACTION:ADD_TO_CART:([^\]]+)\]/i);
          if (match) {
            action = { type: 'ADD_TO_CART', productId: match[1].trim() };
            reply = reply.replace(match[0], '').trim();
          }

          return res.json({ reply, products: isExactMatch ? products : [], action });
        }
      } catch (geminiErr) {
        console.warn('[ai/chat] Google Gemini API error, attempting fallback:', geminiErr.message);
      }
    }

    /* Priority 2: If OpenAI API key is present, execute GPT-4o-mini completion with live DB context */
    if (apiKey) {
      try {
        const openai = new OpenAI({ apiKey });
        const contextBlock = buildContextBlock(products, isExactMatch, systemStats, userSearched, previousProducts);
        const openaiMessages = trimmed.map((m) => ({ role: m.role, content: m.content }));

        const completion = await openai.chat.completions.create({
          model: 'gpt-4o-mini',
          temperature: 0.7,
          max_tokens: 600,
          messages: [
            { role: 'system', content: SYSTEM_PROMPT + contextBlock },
            ...openaiMessages,
          ],
        });

        let reply = completion.choices?.[0]?.message?.content || 'Sorry, I could not generate a response.';
        let action = null;
        const match = reply.match(/\[ACTION:ADD_TO_CART:([^\]]+)\]/i);
        if (match) {
          action = { type: 'ADD_TO_CART', productId: match[1].trim() };
          reply = reply.replace(match[0], '').trim();
        }

        return res.json({ reply, products: isExactMatch ? products : [], action });
      } catch (apiErr) {
        console.warn('[ai/chat] OpenAI call failed, switching to live database response builder:', apiErr.message);
      }
    }

    /* Local Live Database Response Builder (Works for all queries without requiring external API) */
    let reply = "";
    let action = null;

    // 1. Questions about Stores / Vendors
    if (lower.includes('vendor') || lower.includes('shop') || lower.includes('store') || lower.includes('seller')) {
      if (lower.includes('create') || lower.includes('open') || lower.includes('become')) {
        reply = "To open a shop on KTU E-Market:\n1. Click 'Become a Seller' in the navbar\n2. Register your account & store details\n3. Upload your logo and banner\n4. Add your products for admin approval!";
      } else if (systemStats.vendors.length > 0) {
        reply = `We currently have ${systemStats.vendors.length} approved vendor stores on the platform, including: ${systemStats.vendors.join(', ')}.`;
      } else {
        reply = "We have multiple campus vendor stores registered. Explore all shops from the 'Shops' menu above!";
      }
    }
    // 2. Questions about Categories
    else if (lower.includes('category') || lower.includes('categories') || lower.includes('department')) {
      if (systemStats.categories.length > 0) {
        reply = `Our marketplace includes the following product categories: ${systemStats.categories.join(', ')}. Which category would you like to explore?`;
      } else {
        reply = "You can browse items by category on our Marketplace page.";
      }
    }
    // 3. Questions about Orders / Checkout / Delivery
    else if (lower.includes('order') || lower.includes('place') || lower.includes('checkout') || lower.includes('buy')) {
      if (products.length > 0 && (lower.includes('add') || lower.includes('buy') || lower.includes('cart'))) {
        action = { type: 'ADD_TO_CART', productId: products[0].id };
        reply = `I have added ${products[0].name} (GH₵${Number(products[0].price).toFixed(2)}) to your cart!`;
      } else {
        reply = "To place an order:\n1. Find products and click 'Add to Cart'\n2. Go to Checkout\n3. Select Paystack or Pay on Delivery (COD)\n4. Receive your Tracking ID & instant receipt!";
      }
    }
    // 4. Product / Price Questions dynamically matched from DB
    else if (userSearched && isExactMatch && products.length > 0) {
      const topP = products[0];
      if (lower.includes('price') || lower.includes('cost') || lower.includes('how much')) {
        reply = `The price of **${topP.name}** is **GH₵${Number(topP.price).toFixed(2)}** (sold by *${topP.vendor || 'Campus Vendor'}*). Would you like to add it to your cart?`;
      } else {
        const itemSummaries = products.slice(0, 3).map(p => `• **${p.name}** — **GH₵${Number(p.price).toFixed(2)}** (Sold by ${p.vendor || 'Campus Seller'})`).join('\n');
        reply = `I found matching items in our database:\n\n${itemSummaries}\n\nWould you like me to add any of these to your cart?`;
      }
    }
    // 5. Query searched but no direct match
    else if (userSearched) {
      reply = `I searched our live catalog but didn't find an exact match for "${latestText}". You can explore categories like ${systemStats.categories.slice(0, 4).join(', ') || 'Electronics, Fashion'}.`;
    }
    // 6. Greetings / General chat
    else if (lower.includes('hi') || lower.includes('hello') || lower.includes('hey')) {
      reply = `Hello! 👋 I am your KTU E-Market Shopping Assistant connected to our live product catalog. Ask me about products, prices, vendor stores, or categories!`;
    }
    // 7. General fallback
    else {
      reply = `I checked our live database. We have ${systemStats.categories.length} categories and ${systemStats.vendors.length} vendor stores active. How can I help you find what you need?`;
    }

    res.json({ reply, products: isExactMatch ? products : [], action });
  } catch (err) {
    console.error('[ai/chat] Route error:', err);
    res.status(500).json({ message: 'AI assistant encountered an error.' });
  }
});

export default router;
