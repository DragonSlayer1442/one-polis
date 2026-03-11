const axios = require("axios")
const cheerio = require("cheerio")
const supabase = require("./supabase")

async function scrapeWebMentions(keyword) {

  const url = `https://news.google.com/search?q=${keyword}`

  const { data } = await axios.get(url)

  const $ = cheerio.load(data)

  const mentions = []

  $("article h3").each((i, el) => {

    const text = $(el).text()

    if(text){
      mentions.push({
        text: text,
        platform: "web",
        sentiment: "neutral"
      })
    }

  })

  if(mentions.length > 0){

    await supabase
      .from("comments")
      .insert(mentions)

  }

  return mentions

}

module.exports = scrapeWebMentions