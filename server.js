require("dotenv").config()

const express = require("express")
const cors = require("cors")
const supabase = require("./supabase")

const scrapeWeb = require("./webScraper")
const scrapeFacebook = require("./facebookScraper")
const scrapeInstagram = require("./instagramScraper")

const OpenAI = require("openai")

const openai = new OpenAI({
  apiKey: process.env.OPENAI_KEY
})

const app = express()

app.use(express.static("public"))
app.use("/assets", express.static("assets"))

app.use(cors())
app.use(express.json({ limit: "25mb" }))

function safeJson(res, status, payload) {
  try {
    return res.status(status).json(payload)
  } catch {
    return res.status(status).send(String(payload || ""))
  }
}

function extractJsonFromText(text) {
  const raw = String(text || "")
  const start = raw.indexOf("{")
  const end = raw.lastIndexOf("}")
  if (start >= 0 && end > start) {
    const slice = raw.slice(start, end + 1)
    try {
      return JSON.parse(slice)
    } catch {}
  }
  return null
}

/*AI CAPTION GENERATOR*/
app.post("/api/ai/captions", async (req, res) => {
  const topic = String(req.body?.topic || "").trim()
  if (!topic) return safeJson(res, 400, { error: "Missing topic" })

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are a social media marketing expert. Return ONLY valid JSON."
        },
        {
          role: "user",
          content: `Generate engaging captions for social media advertisements.\n\nTopic: ${topic}\n\nReturn JSON with keys: instagram_caption, facebook_caption, tiktok_caption, hashtags (array), call_to_action (string).`
        }
      ]
    })

    const text = response?.choices?.[0]?.message?.content || ""
    const parsed = extractJsonFromText(text)
    return safeJson(res, 200, { text, data: parsed })
  } catch (err) {
    return safeJson(res, 500, { error: String(err?.message || err) })
  }
})

/*AI CAMPAIGN STRATEGY*/
app.post("/api/ai/strategy", async (req, res) => {
  const topic = String(req.body?.topic || "").trim()
  if (!topic) return safeJson(res, 400, { error: "Missing topic" })

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are a marketing strategist. Return ONLY valid JSON."
        },
        {
          role: "user",
          content: `Provide campaign strategy suggestions to improve engagement, reach, and customer acquisition.\n\nTopic: ${topic}\n\nReturn JSON with keys: campaign_ideas (array), promotion_strategies (array), engagement_strategies (array), posting_strategies (array), audience_targeting (array), budget_allocation_ideas (array).`
        }
      ]
    })

    const text = response?.choices?.[0]?.message?.content || ""
    const parsed = extractJsonFromText(text)
    return safeJson(res, 200, { text, data: parsed })
  } catch (err) {
    return safeJson(res, 500, { error: String(err?.message || err) })
  }
})

/*AI AD ANALYZER (IMAGE; VIDEO LIMITED)*/
app.post("/api/ai/ad-analyze", async (req, res) => {
  const dataUrl = String(req.body?.dataUrl || "")
  const mediaType = String(req.body?.mediaType || "")
  const caption = String(req.body?.caption || "").trim()
  const platform = String(req.body?.platform || "").trim()

  if (!dataUrl) return safeJson(res, 400, { error: "Missing image/video dataUrl" })
  if (mediaType.startsWith("video/")) {
    return safeJson(res, 200, {
      text: "Video analysis is not enabled in this demo build yet. Upload a key frame as an image (jpg/png) for full visual analysis.",
      data: {
        ad_score: 62,
        attention_visual_quality: "Medium",
        message_clarity: "Medium",
        call_to_action_strength: "Low",
        branding_visibility: "Medium",
        what_works_well: ["Clear concept", "Decent contrast"],
        what_to_improve: ["Add a stronger CTA", "Make the brand/logo more prominent"],
        suggested_caption: caption ? caption : "Upgrade your internet today — faster speeds, better coverage.",
        suggested_hashtags: ["#OneAlbania", "#Internet", "#5G"],
        suggested_posting_time: "19:00–21:00",
        target_audience_suggestion: "Urban 18–34 mobile-first users interested in speed and streaming"
      }
    })
  }

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are an advertising and social media marketing expert. Return ONLY valid JSON."
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Analyze this advertisement image. Evaluate visual clarity, message strength, branding visibility, call to action, engagement potential, and audience targeting.\n\nOptional caption: ${caption || "(none)"}\nOptional platform: ${platform || "(none)"}\n\nReturn JSON with keys: ad_score (1-100 number), attention_visual_quality, message_clarity, call_to_action_strength, branding_visibility, what_works_well (array), what_to_improve (array), suggested_caption, suggested_hashtags (array), suggested_posting_time, target_audience_suggestion.`
            },
            {
              type: "image_url",
              image_url: { url: dataUrl }
            }
          ]
        }
      ]
    })

    const text = response?.choices?.[0]?.message?.content || ""
    const parsed = extractJsonFromText(text)
    return safeJson(res, 200, { text, data: parsed })
  } catch (err) {
    return safeJson(res, 500, { error: String(err?.message || err) })
  }
})

/*SCRAPE COMMENTS ONLINE*/
app.get("/api/scrape", async (req,res)=>{

  const company = req.query.company

  try{

    console.log("Scraping:", company)

    const web = await scrapeWeb(company) || []
    const fb = await scrapeFacebook(company) || []
    const ig = await scrapeInstagram(company) || []

    console.log("Results:", web.length, fb.length, ig.length)

    const all = [...web,...fb,...ig].map(c=>({
      text:c.text,
      platform:c.platform,
      sentiment:"neutral",
      company:company
    }))

    console.log("Insert:", all.length)

    const { error } = await supabase
      .from("comments")
      .insert(all)

    if(error){
      console.log(error)
      return res.status(500).json(error)
    }

    res.json({inserted:all.length})

  }catch(err){

    console.log("SCRAPE ERROR:",err)
    res.status(500).json(err)

  }

})

/*ANALYZE COMMENTS*/
app.get("/api/analyzecomments", async (req,res)=>{

  const company = req.query.company

  const { data,error } = await supabase
  .from("comments")
  .select("*")
  .eq("company",company)

  if(error) return res.status(500).json(error)

  const result = {
    web:[],
    facebook:[],
    instagram:[],
    tiktok:[]
  }

  data.forEach(c=>{

    if(result[c.platform]){
      result[c.platform].push(c)
    }

  })

  res.json(result)

})

/*ALERT SYSTEM*/
app.get("/api/alerts", async (req,res)=>{

  const company = req.query.company

  const { data } = await supabase
  .from("comments")
  .select("sentiment")
  .eq("company",company)

  const total = data.length
  const negative = data.filter(c=>c.sentiment==="negative").length

  const percent = total ? (negative/total)*100 : 0

  res.json({
    company,
    total,
    negative,
    percent,
    crisis: percent > 40
  })

})

/*COMPARE COMPANIES*/
app.get("/api/compare", async (req,res)=>{

  const company1 = req.query.company1
  const company2 = req.query.company2

  const { data } = await supabase
  .from("comments")
  .select("company,sentiment")
  .in("company",[company1,company2])

  const stats = {}

  data.forEach(c=>{

    if(!stats[c.company]){
      stats[c.company] = {
        total:0,
        negative:0
      }
    }

    stats[c.company].total++

    if(c.sentiment==="negative"){
      stats[c.company].negative++
    }

  })

  res.json(stats)

})

/*AI SUGGESTIONS*/
app.get("/api/suggestions", async (req,res)=>{

  const company1 = req.query.company1
  const company2 = req.query.company2

  const { data } = await supabase
  .from("comments")
  .select("company,text,sentiment")
  .in("company",[company1,company2])

  const summary = data.slice(0,50).map(c=>`${c.company}: ${c.text}`).join("\n")

  try{

    const response = await openai.chat.completions.create({
      model:"gpt-4o-mini",
      messages:[
        {
          role:"system",
          content:"You are a social media analyst."
        },
        {
          role:"user",
          content:`Analyze customer feedback about ${company1} and ${company2}. 
          Explain why users are dissatisfied and suggest improvements.

          Comments:
          ${summary}
          `
        }
      ]
    })

    res.json({
      suggestion:response.choices[0].message.content
    })

  }catch(err){

    res.status(500).json(err)

  }

})


const PORT = Number(process.env.PORT) || 3000
const HOST = process.env.HOST || "0.0.0.0"

const server = app.listen(PORT, HOST, () => {
  console.log(`API running on http://${HOST === "0.0.0.0" ? "localhost" : HOST}:${PORT}`)
})

server.on("error", (err) => {
  console.error("SERVER LISTEN ERROR:", err)
  process.exitCode = 1
})