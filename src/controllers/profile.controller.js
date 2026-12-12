const crypto = require("crypto");
const userModel = require("../models/user.model");

const MAX_AVATAR_BYTES = 256 * 1024;

function hasImageSignature(buffer, imageType) {
  if (imageType === "png") return buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (imageType === "jpeg") return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  return imageType === "webp" && buffer.length >= 12 && buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP";
}

function parseAvatarData(value) {
  if (value === null || value === "") return "";
  if (typeof value !== "string" || value.length > 360000) {
    throw new Error("Profile photo must be 256 KB or smaller");
  }
  const match = value.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/);
  if (!match) throw new Error("Use a PNG, JPEG, or WebP profile photo");
  const [, imageType, encoded] = match;
  const data = Buffer.from(encoded, "base64");
  if (!data.length || data.length > MAX_AVATAR_BYTES || data.toString("base64") !== encoded || !hasImageSignature(data, imageType)) {
    throw new Error("Profile photo is invalid or larger than 256 KB");
  }
  return value;
}

function serializeProfile(user) {
  return {
    _id: user._id,
    ledgerId: user.ledgerId,
    name: user.name,
    email: user.email,
    phone: user.phone || "",
    address: user.address || "",
    avatarData: user.avatarData || "",
  };
}

async function getProfile(req, res) {
  const user = await userModel.findById(req.user._id).select("+avatarData");
  if (!user) return res.status(404).json({ message: "User not found" });
  if (!user.ledgerId) {
    user.ledgerId = `LDG-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
    await user.save();
  }
  return res.status(200).json({ profile: serializeProfile(user) });
}

async function updateProfile(req, res) {
  const user = await userModel.findById(req.user._id).select("+avatarData");
  if (!user) return res.status(404).json({ message: "User not found" });

  if (req.body.name !== undefined) {
    const name = String(req.body.name).trim();
    if (name.length < 2 || name.length > 80) {
      return res.status(400).json({ message: "Name must be between 2 and 80 characters" });
    }
    user.name = name;
  }
  if (req.body.phone !== undefined) {
    const phone = String(req.body.phone).trim();
    if (phone.length > 30 || (phone && !/^[+0-9().\s-]+$/.test(phone))) {
      return res.status(400).json({ message: "Enter a valid phone number" });
    }
    user.phone = phone;
  }
  if (req.body.address !== undefined) {
    const address = String(req.body.address).trim();
    if (address.length > 200) return res.status(400).json({ message: "Address must be 200 characters or fewer" });
    user.address = address;
  }
  if (Object.prototype.hasOwnProperty.call(req.body, "avatarData")) {
    try {
      user.avatarData = parseAvatarData(req.body.avatarData);
    } catch (error) {
      return res.status(400).json({ message: error.message });
    }
  }

  await user.save();
  return res.status(200).json({ profile: serializeProfile(user) });
}

module.exports = { getProfile, updateProfile };
