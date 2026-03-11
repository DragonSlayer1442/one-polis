const fs = require("fs")

const companies = ["One Albania", "Vodafone Albania"]

const platforms = ["twitter","facebook","instagram","news","tiktok"]

// dictionary i komenteve sipas sentiment
const commentsDict = {
  positive: [
    "Great customer support experience",
    "Very good internet speed lately",
    "Network seems stable today",
    "The new package is very good",
    "Signal works perfectly",
    "Fast mobile data today",
    "Really happy with the service",
    "Customer support solved my issue quickly",
    "Good coverage in my area",
    "Reliable connection so far"
  ],

  negative: [
    "Internet is very slow today",
    "Signal keeps dropping",
    "Prices are too expensive",
    "Coverage is bad in my area",
    "Mobile data stopped working",
    "Connection keeps disconnecting",
    "Customer support is not responding",
    "Internet outage again today",
    "Service quality is getting worse",
    "Very unstable network lately"
  ],

  neutral: [
    "Thinking about changing operator",
    "Considering trying this network",
    "I saw a new offer from the operator",
    "Not sure if the coverage is good",
    "Maybe I will switch provider soon",
    "Looking for better mobile plans",
    "Heard mixed reviews about this operator",
    "Checking internet plans",
    "Comparing Vodafone and One",
    "Still deciding which provider to choose"
  ]
}

let comments = []

for(let i=0;i<80;i++){

  const company = i < 40 ? companies[0] : companies[1]

  const sentiments = Object.keys(commentsDict)
  const sentiment = sentiments[Math.floor(Math.random()*sentiments.length)]

  const textList = commentsDict[sentiment]
  const text = textList[Math.floor(Math.random()*textList.length)]

  comments.push({
    company: company,
    platform: platforms[Math.floor(Math.random()*platforms.length)],
    sentiment: sentiment,
    text: text + " #" + i,
    created_at: "2026-03-10"
  })
}

fs.writeFileSync("comments.json",JSON.stringify(comments,null,2))

console.log("Dataset created: comments.json")