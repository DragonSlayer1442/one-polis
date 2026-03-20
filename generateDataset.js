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
    "Reliable connection so far",

    // NEW
    "Honestly ONE Albania has improved a lot recently",
    "Vodafone internet is super fast in Tirana",
    "No complaints, everything working smoothly",
    "Streaming works perfectly, no buffering at all",
    "Best network experience I’ve had so far",
    "4G speed is actually impressive today",
    "Customer care was very polite and helpful",
    "Switched to Vodafone and I’m satisfied",
    "ONE Albania offers are actually worth it",
    "Good value for money overall",
    "Coverage even works well in rural areas",
    "Calls are clear with no interruptions",
    "Internet speed consistent even at peak hours",
    "Activation of package was instant",
    "Finally a telecom that delivers what it promises"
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
    "Very unstable network lately",

    // NEW
    "ONE Albania network is terrible today",
    "Vodafone signal disappeared out of nowhere",
    "Why am I paying this much for such bad service?",
    "Internet barely loads anything",
    "Constant lag when using mobile data",
    "Customer support keeps ignoring my requests",
    "Hidden fees are very annoying",
    "Package expired too quickly for no reason",
    "Very disappointed with Vodafone lately",
    "ONE Albania coverage is weak outside the city",
    "Calls keep dropping mid-conversation",
    "Internet speed drops every evening",
    "This network is unreliable",
    "Worst experience I’ve had with a provider",
    "They really need to fix their infrastructure",
    "Feels like the service is getting worse every month",
    "No signal in important areas of the city",
    "Data finishes way too fast"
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
    "Still deciding which provider to choose",

    // NEW
    "Anyone using ONE Albania lately?",
    "Is Vodafone better than ONE Albania?",
    "Not sure which provider has better speed",
    "Looking at some new offers from Vodafone",
    "Thinking if I should switch from ONE",
    "Just exploring my options for mobile data",
    "Wondering which network is more reliable",
    "Checking reviews before switching",
    "Both operators seem similar honestly",
    "Trying to decide based on price vs quality",
    "Anyone experienced issues with Vodafone recently?",
    "Is ONE Albania good for gaming?",
    "Might change provider depending on coverage",
    "Reading comments before making a decision",
    "Not in a rush, just comparing plans",
    "Curious about network performance in my area",
    "Still researching which operator is better"
  ]
};
let comments = []

for(let i=0;i< 160;i++){

  const company = i < 100 ? companies[0] : companies[1]

  const sentiments = Object.keys(commentsDict)
  const sentiment = sentiments[Math.floor(Math.random()*sentiments.length)]

  const textList = commentsDict[sentiment]
  const text = textList[Math.floor(Math.random()*textList.length)]

function getRandomDateWithinRange(baseDateStr, rangeDays = 14) {
  const baseDate = new Date(baseDateStr);

  // Random offset between -rangeDays and +rangeDays
  const offset = Math.floor(Math.random() * (rangeDays * 2 + 1)) - rangeDays;

  const newDate = new Date(baseDate);
  newDate.setDate(baseDate.getDate() + offset);

  // Format as YYYY-MM-DD
  return newDate.toISOString().split("T")[0];
}
comments.push({
  company: company,
  platform: platforms[Math.floor(Math.random() * platforms.length)],
  sentiment: sentiment,
  text: text + " #" + i,
  created_at: getRandomDateWithinRange("2026-03-10", 14)
});
fs.writeFileSync("comments.json",JSON.stringify(comments,null,2))

console.log("Dataset created: comments.json")}