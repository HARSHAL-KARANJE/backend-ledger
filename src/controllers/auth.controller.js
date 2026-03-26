const userModel = require("../models/user.model");
const jwt = require("jsonwebtoken");
const emailService = require("../services/email.service")


// contoller for our api are created here which acts like a brain of api deciodes what to do 
//we will generate a token for a proof that user is regester or login 

/*
*- user register controller 
*- POST /api/auth/register
*/
async function userRegisterController(req, res) {
  try {
    const { email, password, name } = req.body;

    const isExists = await userModel.findOne({ email });

    if (isExists) {
      return res.status(422).json({
        message: "User already exists with this email",
        status: "failed"
      });
    }

    const user = await userModel.create({
      email,
      password,
      name
    });

    console.log("📩 Calling email function...");
await emailService.sendRegistrationEmail(user.email, user.name);

   

    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "3d" }
    );

    res.cookie("token", token);

    res.status(201).json({
      user: {
        _id: user._id,
        email: user.email,
        name: user.name
      },
      token
    });

  } catch (err) {
    console.log(err);
    res.status(500).json({error: err.message });
  }
}

/*
*-user login controller
* POST /api/auth/login
*/

async function userLoginController(req,res){

  try{
  const{email, password}=req.body

  const user = await userModel.findOne({email}).select("+password"); 

  if(!user){
    return  res.status(401).json({
      message:"Email or password is Invalid"
    })
  }

  const isValidPassword= await  user.comparePassword(password)

  if(!isValidPassword){
      return  res.status(401).json({
      message:"Email or password is Invalid"
    })
  }

  const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "3d" }
    );

    res.cookie("token", token);

    res.status(200).json({
      user: {
        _id: user._id,
        email: user.email,
        name: user.name
      },
      token
    });

    
  }catch(err){
    console.log(err);
    res.status(500).json({error: err.message});
  }

}

module.exports = { userRegisterController
  , userLoginController
 };