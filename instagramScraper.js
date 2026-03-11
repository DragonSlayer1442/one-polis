const puppeteer = require("puppeteer")
const supabase = require("./supabase")

async function scrapeInstagram(hashtag){

  const browser = await puppeteer.launch()

  const page = await browser.newPage()

  await page.goto(`https://www.instagram.com/explore/tags/${hashtag}/`)

  const posts = await page.evaluate(()=>{

    const texts = []

    document.querySelectorAll("span").forEach(el=>{
      if(el.innerText.length > 20){
        texts.push(el.innerText)
      }
    })

    return texts.slice(0,20)

  })

  await browser.close()

  const comments = posts.map(p=>({
    text:p,
    platform:"instagram",
    sentiment:"neutral"
  }))

  if(comments.length){

    await supabase
    .from("comments")
    .insert(comments)

  }

  return comments

}

module.exports = scrapeInstagram