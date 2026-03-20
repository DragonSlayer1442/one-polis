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

app.use(cors())
app.use(express.json())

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