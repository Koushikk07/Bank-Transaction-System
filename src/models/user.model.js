const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, "Email is required for creating a user"],
      trim: true,
      unique: [true, "Email already exist!"],
      lowercase: true,
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        "Please fill a valid email address",
      ],
    },
    name: {
      type: String,
      required: [true, "Name is required for creating a Account."],
    },
    password: {
      type: String,
      required: [true, "Password is required for creating a account."],
      minLength: [6, "Password should be at least 6 Characters."],
      select: false, //password cannt be access by user queries
    },
    systemUser: {
      type: Boolean,
      default: false,
      immutable: true,
      select: false,
    },
    tokenVersion: {
      type: Number,
      default: 0,
      select: false,
    },
  },
  {
    timestamps: true,
  },
);

userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) {
    return;
  }

  const hash = await bcrypt.hash(this.password, 10);
  this.password = hash;
  return;
});

userSchema.methods.comparePassword = async function (password) {
  return await bcrypt.compare(password, this.password); //true or false
};

const userModel = mongoose.model("user", userSchema);

module.exports = userModel;
