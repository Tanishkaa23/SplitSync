import mongoose from "mongoose";

const settlementSchema = new mongoose.Schema(
  {
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Group",
      required: true,
    },
    paidBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    paidTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isSafeInteger,
        message: "Amount must be an integer in paise",
      },
    },
    note: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    paymentDate: {
      type: Date,
      default: Date.now,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true },
);

settlementSchema.index({ group: 1, paymentDate: -1, _id: -1 });
settlementSchema.index({ paidBy: 1 });
settlementSchema.index({ paidTo: 1 });

const Settlement = mongoose.model("Settlement", settlementSchema);

export default Settlement;
