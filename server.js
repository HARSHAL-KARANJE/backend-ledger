require("dotenv").config() // for process.env

//this is where we run the server 
// require is old and the export and import is new still we use the require .. becz company already use this to create 

const app = require("./src/app")
const connectToDB= require("./src/config/db")

connectToDB()

app.listen(3000, ()=>{
    console.log("server is running on the port 3000")
})

// to connect the server to the mongoDb dataBase need to insatll some e