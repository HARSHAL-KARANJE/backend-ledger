const accountModel = require("../models/account.model");

// here we will create a controller which will  create a account for the user by asking the data form the user but it will
// also check that whether the user is regester or the login 

// to verify this above thing wwe will create a modlleware
// such that it will verify using the the token does  it already exists or not 
// for  creating a accounts

// logic likh salkte hai hamara ek acoount kasie create hoga kyuki api bana diya

async function createAccountController(req, res){

    const user = req.user;

    const account = await accountModel.create({
        user: user._id
    })

    res.status(201).json({
        account
    })

}

module.exports = {
    createAccountController
}