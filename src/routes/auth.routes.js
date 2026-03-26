// authentication related routes here it will be like login , regester

const express = require("express")
const authController = require("../controllers/auth.controller")

const router = express.Router()

//now we will create a  two api for the regester and the logiin 

//api for register 
/* POST api/auth/register */
router.post("/register", authController.userRegisterController);

//api for the login 
/*POST api/auth/login */
router.post("/login", authController.userLoginController)

module.exports= router