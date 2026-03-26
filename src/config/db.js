const mongoose = require("mongoose");

function connectToDB(){
    mongoose.connect(process.env.MONGO_URI )
    .then(()=>{
        console.log("server is connected to DB")
    })

    .catch((err)=>{
        console.log("DB Connection Error")
        process.exit(1)// means stop the sever if connection error occur
    })
}

module.exports = connectToDB;