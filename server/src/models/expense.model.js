import mongoose from "mongoose";

const expenseSchema = new mongoose.Schema({
    group: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Group",
        required: true
    },
    title: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100
    },
    description: {
        type: String,
        trim: true,
        maxlength: 500,
        default: ""
    },
    amount: {
        type: Number,
        required: true,
        min: 1,
        validate: {
            validator: Number.isSafeInteger,
            message: "Amount must be an integer in paise"
        }
    },
    paidBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    splitType: {
        type: String,
        enum: ["equal", "exact", "percentage", "shares"],
        default: "equal"
    },
    splits: [
        {
            _id: false,
            user: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User",
                required: true
            },
            amount: {
                type: Number,
                required: true,
                min: 0,
                validate: {
                    validator: Number.isSafeInteger,
                    message: "Split amount must be an integer in paise"
                }
            },
            value: {
                type: Number,
                min: 0
            }
        }
    ],
    category: {
        type: String,
        enum: [
            "food",
            "travel",
            "shopping",
            "entertainment",
            "accommodation",
            "bills",
            "other"
        ],
        default: "other"
    },
    expenseDate: {
        type: Date,
        default: Date.now
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    }
},
{ timestamps: true }
);

expenseSchema.index({ group: 1, expenseDate: -1, _id: -1 });
expenseSchema.index({ paidBy: 1 });
expenseSchema.index({ "splits.user": 1 });

const Expense = mongoose.model("Expense", expenseSchema);

export default Expense;