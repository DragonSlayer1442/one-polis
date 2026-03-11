const axios = require("axios")
const supabase = require("./supabase")

async function scrapeFacebook(query){

  const options = {
    method: "GET",
    url: "https://facebook-scraper3.p.rapidapi.com/search/pages",
    params: { query: query },
    headers: {
      "x-rapidapi-key": process.env.RAPID_KEY,
      "x-rapidapi-host": "facebook-scraper3.p.rapidapi.com"
    }
  }

  const response = await axios.request(options)

  const results = response.data.data || []

  const comments = results.map(r => ({
    text: r.name,
    platform: "facebook",
    sentiment: "neutral"
  }))

  if(comments.length){

    await supabase
      .from("comments")
      .insert(comments)

  }

  return comments

}

module.exports = scrapeFacebook