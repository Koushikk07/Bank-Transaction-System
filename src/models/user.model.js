const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");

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
      trim: true,
      maxlength: 80,
    },
    ledgerId: {
      type: String,
      unique: true,
      sparse: true,
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 30,
      default: "",
    },
    address: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "",
    },
    avatarData: {
      type: String,
      select: false,
      default: "",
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
  if (this.isNew && !this.ledgerId) {
    this.ledgerId = `LDG-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
  }

  if (this.isModified("password")) {
    const hash = await bcrypt.hash(this.password, 10);
    this.password = hash;
  }
});

userSchema.methods.comparePassword = async function (password) {
  return await bcrypt.compare(password, this.password); //true or false
};

const userModel = mongoose.model("user", userSchema);

module.exports = userModel;
