const ledgerModel = require("./ledger.model")
const mongoose = require("mongoose")

const accountSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "user",
        required: [true, "Account must be associated with the user"],
        index: true // beccz when repeated things get search then speed gets incresed 
    },

    status: {
        type: String,
        enum: {
            values: ["ACTIVE", "FROZEN", "CLOSED"],
            message: "Status can be either Active , Frozen or Closed",
        },
        default: "ACTIVE"
    },

    currency: {
        type: String,
        required: [true, "Currency is required for creating an account"],
        default: "INR"
    }

}, {
    timestamps: true
})

accountSchema.index({ user: 1, status: 1 }) // compound index on this 

accountSchema.methods.getBalance = async function () {

    const balanceData = await ledgerModel.aggregate([
        { $match: { account: this._id } },
        {
            $group: {
                _id: null,
                totalDebit: {
                    $sum: {
                        $cond: [
                            { $eq: ["$type", "DEBIT"] },
                            "$amount",
                            0
                        ]
                    }
                },

                totalCredit: {
                    $sum: {
                        $cond: [
                            { $eq: ["$type", "CREDIT"] },
                            "$amount",
                            0
                        ]
                    }
                }
            }
        },
        {
            $project: {
                _id: 0,
                balance: { $subtract: ["$totalCredit", "$totalDebit"] }
            }
        }

    ]) // aggreggation pipeline fo mongoDb used here

    if (balanceData.length === 0) {
        return 0
    }

    return balanceData[0].balance
}

const accountModel = mongoose.model("account", accountSchema)

module.exports = accountModel