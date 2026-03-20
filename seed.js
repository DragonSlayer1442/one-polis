require("dotenv").config()

const supabase = require("./supabase")
const fs = require("fs")

async function seed() {

  const comments = JSON.parse(
    fs.readFileSync("./comments.json")
  )


  const { error } = await supabase
    .from("comments")
    .insert(comments)

  if (error) console.log(error)
  else console.log("Comments inserted")

}

seed()