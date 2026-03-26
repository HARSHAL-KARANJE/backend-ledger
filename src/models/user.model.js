// here we will work on the authentication 
// we also need to create some end point where user can regeter also and login also 

const mongoose = require("mongoose")
const bcrypt = require("bcryptjs")

const userSchema=  new mongoose.Schema({
    email:{
        type: String , 
        required: [true, "Email is require to login"],
        lowercase:true, 
        trim:true,
        match:[ /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, "Invalid Email"]  ,   // for  checking the email format by regex
        unique :[true , "Email already exists"]
    }, 

    name :{
        type: String,
        required: [true, "name is required of creating a account"]
    },
    password:{
        type : String , 
        required:[true, "password is required to create a account"],
        minlength :[6, "6 character are minimun required for the password"], 
        select: false
    },
    systemUser:{
        type:Boolean, 
        default:false, 
        immutable:true, 
        select:false
    }

}, {
    timestamps:true // this stores when user was created and what last time the data was updated 
})

userSchema.pre("save",async function(next){

    if(!this.isModified("password")){
        return ;
    }

    const hash = await bcrypt.hash(this.password ,10)
    this.password = hash;
    //basically if user changes his password then we convert the password into the hash and save the password in hash 
    return ;
})

/*👉 1. To secure user passwords

Instead of saving:

password = "harshal123"

We store:

password = "$2b$10$XyZ...hashedvalue"

👉 So even if database is hacked → passwords are safe ✅ */


userSchema.methods.comparePassword = async function(password){
    return await bcrypt.compare(password , this.password)
}// basically when user enter the password to login in future we will compare this in this way 

const userModel = mongoose.model("user", userSchema)

module.exports = userModel